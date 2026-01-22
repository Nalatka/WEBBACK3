const express = require('express');
const mongoose = require('mongoose');
const Task = require('./models/Task');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to parse JSON bodies
app.use(express.json());

// Helper function to validate MongoDB ObjectId
const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// MongoDB connection with improved error handling
mongoose.connect('mongodb://localhost:27017/todolist', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error.message);
    console.error('Please make sure MongoDB is running on localhost:27017');
    process.exit(1); // Exit the process if database connection fails
  });

// Handle MongoDB connection events
mongoose.connection.on('error', (error) => {
  console.error('MongoDB connection error:', error.message);
});

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected. Attempting to reconnect...');
});

// Routes

// POST /todo - Create a new task
app.post('/todo', async (req, res) => {
  try {
    const { title, completed } = req.body;
    
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const task = new Task({
      title,
      completed: completed || false
    });

    const savedTask = await task.save();
    res.status(201).json(savedTask);
  } catch (error) {
    // Handle validation errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    // Handle database errors
    if (error.name === 'MongoServerError' || error.name === 'MongoError') {
      return res.status(500).json({ error: 'Database error occurred' });
    }
    res.status(500).json({ error: error.message });
  }
});

// GET /todo - Retrieve all tasks
app.get('/todo', async (req, res) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    // Handle database errors
    if (error.name === 'MongoServerError' || error.name === 'MongoError') {
      return res.status(500).json({ error: 'Database error occurred while fetching tasks' });
    }
    res.status(500).json({ error: error.message });
  }
});

// PUT /todo/:id - Update an existing task
app.put('/todo/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate ObjectId format
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid task ID format' });
    }

    const { title, completed } = req.body;

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (completed !== undefined) updateData.completed = completed;

    const task = await Task.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    // Handle missing resource
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json(task);
  } catch (error) {
    // Handle validation errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    // Handle database errors
    if (error.name === 'MongoServerError' || error.name === 'MongoError') {
      return res.status(500).json({ error: 'Database error occurred while updating task' });
    }
    res.status(500).json({ error: error.message });
  }
});

// DELETE /todo/:id - Delete a task
app.delete('/todo/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate ObjectId format
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid task ID format' });
    }

    const task = await Task.findByIdAndDelete(id);

    // Handle missing resource
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({ message: 'Task deleted successfully', task });
  } catch (error) {
    // Handle database errors
    if (error.name === 'MongoServerError' || error.name === 'MongoError') {
      return res.status(500).json({ error: 'Database error occurred while deleting task' });
    }
    res.status(500).json({ error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
