import { beforeEach, describe, expect, it } from "vitest";
import { TaskStatus } from "@/generated/prisma/enums";
import { MIN_POSITION_GAP } from "@/modules/board/domain/position";
import { SortOrder, TaskSort } from "@/modules/tasks/domain/task.schemas";
import { createTask, createUserWithProject } from "./helpers/factories";
import { api, type ErrorBody } from "./helpers/routes";
import { actAs } from "./helpers/session";

let ctx: Awaited<ReturnType<typeof createUserWithProject>>;

beforeEach(async () => {
  ctx = await createUserWithProject();
  actAs(ctx.user.id);
});

/** Columna del kanban tal como la pide el tablero: filtrada por estado y ordenada por posición. */
async function column(status: TaskStatus) {
  const { body } = await api.listTasks({ status, sort: TaskSort.POSITION, order: SortOrder.ASC });
  return body;
}

describe("Movimiento en el kanban (F07)", () => {
  it("TC-I-24: mover al inicio de otra columna cambia el estado y la deja la primera", async () => {
    const first = await createTask(ctx.user.id, ctx.project.id, { title: "A", position: 1024 });
    await createTask(ctx.user.id, ctx.project.id, { title: "B", position: 2048 });
    const moving = await createTask(ctx.user.id, ctx.project.id, {
      title: "C",
      status: TaskStatus.IN_PROGRESS,
    });

    const { status, body } = await api.moveTask(moving.id, {
      status: TaskStatus.TODO,
      afterId: first.id,
    });

    expect(status).toBe(200);
    expect(body.status).toBe(TaskStatus.TODO);
    expect((await column(TaskStatus.TODO)).map((task) => task.title)).toEqual(["C", "A", "B"]);
    expect(await column(TaskStatus.IN_PROGRESS)).toEqual([]);
  });

  it("TC-I-25: mover a una columna vacía, sin vecinas, es válido", async () => {
    const task = await createTask(ctx.user.id, ctx.project.id);

    const { status, body } = await api.moveTask(task.id, { status: TaskStatus.IN_PROGRESS });

    expect(status).toBe(200);
    expect(body.status).toBe(TaskStatus.IN_PROGRESS);
  });

  it("TC-I-26: vecinas de otra columna o en orden inverso dan 400", async () => {
    const a = await createTask(ctx.user.id, ctx.project.id, { position: 1024 });
    const b = await createTask(ctx.user.id, ctx.project.id, { position: 2048 });
    const done = await createTask(ctx.user.id, ctx.project.id, { status: TaskStatus.DONE });
    const moving = await createTask(ctx.user.id, ctx.project.id, {
      status: TaskStatus.IN_PROGRESS,
    });

    const wrongColumn = await api.moveTask(moving.id, {
      status: TaskStatus.TODO,
      beforeId: done.id,
    });
    expect(wrongColumn.status).toBe(400);
    expect((wrongColumn.body as unknown as ErrorBody).error.message).toBe(
      "Las tarjetas vecinas deben estar en la columna destino",
    );

    const reversed = await api.moveTask(moving.id, {
      status: TaskStatus.TODO,
      beforeId: b.id,
      afterId: a.id,
    });
    expect(reversed.status).toBe(400);
    expect((reversed.body as unknown as ErrorBody).error.message).toBe(
      "La tarjeta anterior debe ir antes que la siguiente",
    );
  });

  it("TC-I-27: mover a Hecha fija completedAt y sacarla lo limpia", async () => {
    const task = await createTask(ctx.user.id, ctx.project.id);

    const done = await api.moveTask(task.id, { status: TaskStatus.DONE });
    expect(done.body.completedAt).not.toBeNull();

    const reopened = await api.moveTask(task.id, { status: TaskStatus.TODO });
    expect(reopened.body.completedAt).toBeNull();
  });
});

describe("Renumeración de la columna (F13)", () => {
  it("TC-I-28: insertar 40 veces en el mismo hueco renumera la columna y conserva el orden", async () => {
    for (const [index, title] of ["A", "B", "C"].entries()) {
      await createTask(ctx.user.id, ctx.project.id, { title, position: (index + 1) * 1024 });
    }
    const INSERTIONS = 40;

    for (let i = 0; i < INSERTIONS; i++) {
      const [first, second, third] = await column(TaskStatus.TODO);
      const { status } = await api.moveTask(third!.id, {
        status: TaskStatus.TODO,
        beforeId: first!.id,
        afterId: second!.id,
      });
      expect(status).toBe(200);

      // Tras cada inserción, la tarjeta movida queda la segunda: el orden relativo se mantiene.
      const after = await column(TaskStatus.TODO);
      expect(after[1]!.id).toBe(third!.id);
      expect(after[0]!.id).toBe(first!.id);
    }

    // 40 puntos medios sucesivos reducirían el hueco a ~1024/2^40 ≈ 1e-9 < mínimo:
    // solo es posible terminar con huecos amplios si la columna se renumeró por el camino.
    const positions = (await column(TaskStatus.TODO)).map((task) => task.position);
    for (let i = 1; i < positions.length; i++) {
      expect(positions[i]! - positions[i - 1]!).toBeGreaterThan(MIN_POSITION_GAP);
    }
  });
});
