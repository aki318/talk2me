import express from "express";
import cors from "cors";
import helmet from "helmet";

import path from "path";
import { fileURLToPath } from "url";

const frontendPath = path.join("frontend","index.html");

const __filename = fileURLToPath(import.meta.url);

// Get current directory path
const __dirname = path.dirname(__filename);

import {generate} from "./chatBot.js";

const app = express();

app.use(helmet());
app.use(cors())
app.use(express.json());

// Serve frontend folder
app.use(express.static(path.join(__dirname, "frontend")));

app.get("/", (req, res) => {
    res.send("Express API is running on Vercel!");
});

app.post("/chat", async (req, res, next) =>{
    if(!req.body || typeof req.body !== "object" || Array.isArray(req.body)){
        return res.status(400).json({
            message: "Invalid request body"
        });
    }

    const  {message, threadId} = req.body;

    if(typeof message !== "string" || !message.trim() || message.length > 500){
        return res.status(400).json({
            message: "Message must be a string between 1 and 500 characters"
        });
    }

    if(typeof threadId !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(threadId)){
        return res.status(400).json({
            message: "Invalid thread ID"
        });
    }

    try {
        const result = await generate(message.trim(), threadId);

        return res.json({
            message: result
        });

    }
    catch (error) {
        next(error);
    }
});


app.listen(8000, () => {
    console.log("Server running on port 8000");
});