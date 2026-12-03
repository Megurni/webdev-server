import model from "./model";
import {randomUUID} from "node:crypto";
export default function TodosDao() {
 const findTodos = (completed?: boolean) => model.find(completed === undefined ? {} : {completed}).lean();
 const findTodoById = (id) => model.findById(id).lean();
 const createTodo = (todo) => model.create({...todo, _id: randomUUID()});
 const updateTodo = (id, {_id, ...updates}) => model.findByIdAndUpdate(id, {$set: updates}, {returnDocument: "after", runValidators: true}).lean();
 const deleteTodo = (id) => model.deleteOne({_id: id});
 return {findTodos, findTodoById, createTodo, updateTodo, deleteTodo};
}
