const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 3000;

// Middleware to parse incoming JSON requests
app.use(express.json());

// Enable CORS so your frontend can talk to this backend
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    next();
});

// ==========================================
// 1. MIDDLEWARE FUNCTIONS
// ==========================================

// A. Logger Middleware: outputs all requests to the server console
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} request made to:${req.url}`);
    next();
});

// B. Static File Middleware: returns lesson images or a 404 error if the file doesn't exist
app.use('/images', (req, res, next) => {
    const filePath = path.join(__dirname, 'images', req.url);
    fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
            return res.status(404).json({ error: 'Image file does not exist!' });
        }
        next();
    });
}, express.static(path.join(__dirname, 'images')));


// ==========================================
// 2. MONGODB CONNECTION (Native Driver)
// ==========================================
const uri = "mongodb+srv://ashakirah06_db_user:SS_ah2706@cluster0.ykdad82.mongodb.net/?retryWrites=true&w=majority";
let db;

MongoClient.connect(uri)
    .then(client => {
        console.log('Connected successfully to MongoDB Atlas');
        db = client.db('afterschool'); // Your database name
    })
    .catch(error => {
        console.error('Database connection failed:', error);
    });


// ==========================================
// 3. REST API ROUTES
// ==========================================

// Root test route
app.get('/', (req, res) => {
    res.send('After-School Activities API is running...');
});

// A. GET Route /lessons: returns all lessons as JSON
app.get('/lessons', async (req, res) => {
    try {
        const lessons = await db.collection('lesson').find({}).toArray();
        res.json(lessons);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch lessons' });
    }
});

// B. POST Route /order: saves a new order to the "order" collection
app.post('/order', async (req, res) => {
    try {
        const newOrder = req.body;
        const result = await db.collection('order').insertOne(newOrder);
        res.status(201).json({ message: 'Order saved successfully', orderId: result.insertedId });
    } catch (error) {
        res.status(500).json({ error: 'Failed to save order' });
    }
});

// C. PUT Route /lessons/:id: updates any attribute in a lesson
app.put('/lessons/:id', async (req, res) => {
    try {
        const lessonId = req.params.id;
        const updateData = req.body;

        const result = await db.collection('lesson').updateOne(
            { _id: new ObjectId(lessonId) },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({ error: 'Lesson not found' });
        }

        res.json({ message: 'Lesson updated successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update lesson' });
    }
});

// Start the server
app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});