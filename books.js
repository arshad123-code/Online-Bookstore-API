const express = require('express');
const mongoose = require('mongoose');
const Book = require('../models/book');

const router = express.Router();

function validateBookInput(book) {
  if (
    !book ||
    typeof book.title !== 'string' ||
    book.title.trim() === '' ||
    typeof book.author !== 'string' ||
    book.author.trim() === '' ||
    book.price === undefined ||
    book.price === null ||
    book.price === '' ||
    Number.isNaN(Number(book.price))
  ) {
    return 'Title, author and a valid price are required.';
  }

  if (Number(book.price) < 0) {
    return 'Price cannot be negative.';
  }

  return null;
}

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/books
router.get('/', async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;

  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1) {
    return res.status(400).json({ message: 'Page and limit must be positive integers.' });
  }

  const filter = {};

  if (req.query.author) {
    filter.author = { $regex: escapeRegex(req.query.author), $options: 'i' };
  }

  if (req.query.genre) {
    filter.genre = { $regex: escapeRegex(req.query.genre), $options: 'i' };
  }

  try {
    const totalBooks = await Book.countDocuments(filter);
    const books = await Book.find(filter)
      .skip((page - 1) * limit)
      .limit(limit);

    return res.status(200).json({
      totalBooks,
      totalPages: Math.ceil(totalBooks / limit),
      currentPage: page,
      books,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Database error while retrieving books.' });
  }
});

// GET /api/books/:id
router.get('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid book ID.' });
  }

  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    return res.status(200).json(book);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Database error while retrieving the book.' });
  }
});

// POST /api/books
router.post('/', async (req, res) => {
  const validationError = validateBookInput(req.body);
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  try {
    const book = await Book.create(req.body);
    return res.status(201).json({ message: 'Book created successfully.', book });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }

    console.error(error);
    return res.status(500).json({ message: 'Database error while creating the book.' });
  }
});

// PUT /api/books/:id
router.put('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid book ID.' });
  }

  const validationError = validateBookInput(req.body);
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  try {
    const book = await Book.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    return res.status(200).json({ message: 'Book updated successfully.', book });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }

    console.error(error);
    return res.status(500).json({ message: 'Database error while updating the book.' });
  }
});

// DELETE /api/books/:id
router.delete('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid book ID.' });
  }

  try {
    const book = await Book.findByIdAndDelete(req.params.id);

    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    return res.status(200).json({ message: 'Book deleted successfully.', book });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Database error while deleting the book.' });
  }
});

module.exports = router;
