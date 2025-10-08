// src/models/Todo.js
const mongoose = require("mongoose");

const { Schema } = mongoose;

const todoSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, "A todo must have a title"],
      trim: true,
      maxlength: [200, "Title maximum length is 200 characters"]
    },
    description: {
      type: String,
      trim: true,
      default: ""
    },
    completed: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true // adds createdAt and updatedAt automatically
  }
);

// Export the model. Collection will be 'todos' (mongoose pluralizes 'Todo').
module.exports = mongoose.model("Todo", todoSchema);
