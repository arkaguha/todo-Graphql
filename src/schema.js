// src/schema.js
const { gql } = require("apollo-server-express");
const Todo = require("./models/Todo");
const { GraphQLError } = require("graphql");

/*
  typeDefs: defines GraphQL types, queries, and mutations.
  resolvers: implement how to fetch/create/update/delete data.
*/

const typeDefs = gql`
  scalar DateTime

  type Todo {
    id: ID!
    title: String!
    description: String
    completed: Boolean!
    createdAt: DateTime
    updatedAt: DateTime
  }

  input CreateTodoInput {
    title: String!
    description: String
  }

  input UpdateTodoInput {
    title: String
    description: String
    completed: Boolean
  }

  type Query {
    # Fetch all todos (optionally only completed or only incomplete)
    getTodos(completed: Boolean): [Todo!]!
    getTodos(): [Todo!]!

    # Fetch single todo by ID
    getTodo(id: ID!): Todo
  }

  type Mutation {
    createTodo(input: CreateTodoInput!): Todo!
    updateTodo(id: ID!, input: UpdateTodoInput!): Todo!
    deleteTodo(id: ID!): Boolean! # returns true if deletion succeeded
    toggleTodo(id: ID!): Todo! # convenience mutation toggles completed flag
  }
`;

const resolvers = {
  // Simple DateTime scalar mapping — return ISO strings to client
  // (Apollo / GraphQL default scalar DateTime not included; this is minimal)
  DateTime: {
    // value from resolvers (Date) -> client (string)
    serialize(value) {
      return value instanceof Date ? value.toISOString() : value;
    }
  },

  Query: {
    // getTodos: if completed arg provided, filter by it; otherwise return all
    async getTodos(_, { completed }) {
      const filter = typeof completed === "boolean" ? { completed } : {};
      const todos = await Todo.find(filter).sort({ createdAt: -1 }); // newest first
      return todos;
    },

    // getTodo: fetch by MongoDB _id
    async getTodo(_, { id }) {
      if (!id) throw new GraphQLError("ID is required");
      const todo = await Todo.findById(id);
      if (!todo) return null;
      return todo;
    }
  },

  Mutation: {
    // createTodo: validate input at mongoose level
    async createTodo(_, { input }) {
      const { title, description } = input;
      // additional server-side validation (optional)
      if (!title || title.trim().length === 0) {
        throw new GraphQLError("Title must not be empty");
      }
      const newTodo = await Todo.create({ title: title.trim(), description });
      return newTodo;
    },

    // updateTodo: partially update allowed fields
    async updateTodo(_, { id, input }) {
      if (!id) throw new GraphQLError("ID is required");
      const updated = await Todo.findByIdAndUpdate(
        id,
        { $set: input },
        { new: true, runValidators: true }
      );
      if (!updated) {
        throw new GraphQLError("Todo not found");
      }
      return updated;
    },

    // deleteTodo: remove by id
    async deleteTodo(_, { id }) {
      if (!id) throw new GraphQLError("ID is required");
      const deleted = await Todo.findByIdAndDelete(id);
      return !!deleted; // true if removed, false if not found
    },

    // toggleTodo: flip completed flag
    async toggleTodo(_, { id }) {
      if (!id) throw new GraphQLError("ID is required");
      const todo = await Todo.findById(id);
      if (!todo) throw new GraphQLError("Todo not found");
      todo.completed = !todo.completed;
      await todo.save();
      return todo;
    }
  },

  // Map Mongoose's _id to GraphQL id
  Todo: {
    id(parent) {
      return parent._id.toString();
    }
  }
};

module.exports = { typeDefs, resolvers };
