import model from "./model";
import { v4 as uuidv4 } from "uuid";
export default function TodosDao() {
  const findTodos = (completed?: boolean) => model.find(completed === undefined ? {} : { completed });
  const findTodoById = (id: string) => model.findById(id);
  const createTodo = (todo) => model.create({ ...todo, _id: uuidv4() });
  const updateTodo = (id: string, todo) => {
    const { _id, __v, ...updates } = todo;
    return model.findByIdAndUpdate(id, { $set: updates }, { returnDocument: "after", runValidators: true });
  };
  const deleteTodo = (id: string) => model.deleteOne({ _id: id });
  return { findTodos, findTodoById, createTodo, updateTodo, deleteTodo };
}
