// src/index.js
require("dotenv").config();
const express = require("express");
const { ApolloServer } = require("apollo-server-express");
const mongoose = require("mongoose");

const { typeDefs, resolvers } = require("./schema");

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI;

async function startServer() {
  // 1) Create Apollo server with schema & resolvers
  const apolloServer = new ApolloServer({
    typeDefs,
    resolvers,
    // Basic playground & introspection enabled in non-production
    introspection: true
  });

  await apolloServer.start();

  // 2) Create express app and apply apollo middleware
  const app = express();

  // optional: simple health check
  app.get("/", (req, res) => {
    res.send("Todo GraphQL API is running. Visit /graphql for playground.");
  });

  apolloServer.applyMiddleware({ app, path: "/graphql" });

  // 3) Connect to MongoDB
  if (!MONGO_URI) {
    console.error("MONGO_URI not set in environment. Exiting.");
    process.exit(1);
  }

  // Mongoose connection options (modern recommended options)
  const mongooseOptions = {
    useNewUrlParser: true,
    useUnifiedTopology: true
  };

  mongoose
    .connect(MONGO_URI, mongooseOptions)
    .then(() => {
      console.log("Connected to MongoDB");
      // 4) Start HTTP server
      app.listen(PORT, () =>
        console.log(`Server ready at http://localhost:${PORT}${apolloServer.graphqlPath}`)
      );
    })
    .catch((err) => {
      console.error("Error connecting to MongoDB:", err);
    });
}

startServer();
