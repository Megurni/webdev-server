import mongoose from "mongoose";
import TodosDao from "./Todos/dao";
export default function Lab6(app) {
  const dao = TodosDao();
  app.get("/lab6/status", (req, res) => res.json({
    mongo: mongoose.connection.readyState === 1,
    configured: Boolean(process.env.DATABASE_CONNECTION_STRING),
    readyState: mongoose.connection.readyState, database: mongoose.connection.name,
  }));
  app.get("/lab6/todos", async (req, res) => res.json(await dao.findTodos(req.query.completed === undefined ? undefined : req.query.completed === "true")));
  app.get("/lab6/todos/:id", async (req, res) => {
    const todo = await dao.findTodoById(req.params.id);
    if (!todo) return res.sendStatus(404);
    res.json(todo);
  });
  app.post("/lab6/todos", async (req, res) => res.json(await dao.createTodo(req.body)));
  app.put("/lab6/todos/:id", async (req, res) => {
    const todo = await dao.updateTodo(req.params.id, req.body);
    if (!todo) return res.sendStatus(404);
    res.json(todo);
  });
  app.delete("/lab6/todos/:id", async (req, res) => res.json(await dao.deleteTodo(req.params.id)));
}
