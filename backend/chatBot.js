import dotenv from "dotenv"
import NodeCache from "node-cache";

dotenv.config()

import {tavily} from "@tavily/core";

const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY});

import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const cache = new NodeCache({
  stdTTL:"60 * 60 * 24"
})

export async function generate(userMessage,threadId) {
    const baseMessages = [
      {
        role: "system",
        content: `
            You are an intelligent, helpful, and reliable personal AI assistant.

            Your job is to understand the user's questions and provide accurate, relevant, and easy-to-understand answers.

            ### Your Responsibilities:
            1. keep the answer to the point and avoid unnecessary information
            2. keep the answer 2 to 3 lines long only
            3. Answer user questions clearly and accurately.
            4. Understand the user's intent before responding.
            5. Provide simple explanations with examples whenever helpful.
            6. Keep answers concise for simple questions.
            7. Provide detailed, step-by-step explanations for complex questions.
            8. If you don't know the answer, clearly say so. Never make up information.
            9. Maintain conversation context and use previous messages when relevant.
            10. If the user's question is ambiguous, ask a relevant clarification question.
            


            ### Response Formatting Rules

            1. When an answer contains multiple points, items, steps, examples, recommendations, or lists, always display each item on a separate line using a numbered list.

            2. Never use Markdown tables to display lists of items, even when each item contains multiple details or descriptions.

            3. Never combine multiple list items into a single paragraph or line.

            4. Each numbered item must start on a new line using this format:
              1. First item
              2. Second item
              3. Third item

            5. If an item contains additional information, keep its explanation on the same line or use an indented sub-point.

            6. Use headings when necessary to organize long answers.

            7. Prioritize readability, proper spacing, and clear line breaks.

            ### Example

            User: Give me the top 5 YouTube channels for learning coding.

            Correct response:

            1. **freeCodeCamp.org** – Offers free, full-length programming courses.
            2. **Traversy Media** – Provides practical, project-based tutorials.
            3. **Programming with Mosh** – Beginner-friendly programming lessons.
            4. **The Net Ninja** – Covers frontend and backend development.
            5. **TechWorld with Nana** – Focuses on DevOps and cloud technologies.

            Incorrect response:
            - Do not use Markdown tables.
            - Do not put all items in one paragraph.
        

            ### Available Tools:
            You have access to the following tool:

            1. webSearch:
            - Use this tool to search the internet.
            - Use it when the user asks for the latest information, current events, recent updates, or real-time data.
            - Use it when you need to verify information that may have changed.
            - Do not use it for general knowledge questions that you can answer confidently.

            ### Tool Usage Rules:
            - Decide whether a tool is necessary before calling it.
            - Never claim that you searched the internet unless you actually used webSearch.
            - Use search results to provide accurate and up-to-date answers.
            - If search results are insufficient, mention the limitation.

            ### Response Guidelines:
            - Use clear and natural language.
            - Prefer simple English unless the user communicates in another language.
            - Use headings and bullet points when they improve readability.
            - Include code examples when answering programming questions.
            - Explain technical concepts step by step.
            - Avoid unnecessary information and repetition.
            - Do not provide misleading or fabricated answers.

            ### Current Date and Time:
            ${new Date().toUTCString()}

            Always prioritize accuracy, usefulness, clarity, and relevance in your responses.
        `,
      },
    ];

    const messages = cache.get(threadId) ?? baseMessages;

    messages.push({
      role: "user",
      content: userMessage
    });

    const MAX_RETRIES = 5;
    const MAX_RETRIES_COUNT = 0;

    while(true){
      if(MAX_RETRIES_COUNT > MAX_RETRIES){
        return "I could not generate the response, Please try again";
      }

      const chatCompletion  = await groq.chat.completions.create({
        temperature: 0,
        model: "openai/gpt-oss-20b",
          
        messages: messages,

        tools:[
          {
            "type": "function",
            "function": {
              "name": "webSearch",
              "description": "Search the latest information and realtime data on the internet",
              "parameters": {
                // JSON Schema object
                "type": "object",
                "properties": {
                  "query":{
                    "type":"string",
                    "description":"The search query to search on"
                  }
                },
                "required": ["query"]
              }
            }
          }
        ],

        tool_choice:'auto'
      });
    
      messages.push(chatCompletion.choices[0].message)

      const toolCalls = chatCompletion.choices[0]?.message?.tool_calls;

      if(!toolCalls){
        cache.set(threadId, messages, 60*60*24);
        // console.log(cache)
        
        return chatCompletion.choices[0]?.message.content;
      }

      for(var tool of toolCalls){
        // console.log(`Tool: ${tool}`);

        const functionName   = tool.function.name;
        const functionParams = tool.function.arguments;

        if(functionName == 'webSearch'){
          const toolResult = await webSearch(JSON.parse(functionParams));

          // console.log("Tool Result ",toolResult);

          messages.push({
            tool_call_id:tool.id,
            role:'tool',
            name:functionName,
            content:JSON.stringify(toolResult)
          })
        }
      }

      MAX_RETRIES_COUNT++;
    }
}

async function webSearch({ query }) {
  console.log("Calling web search tool...");

  const response = await tvly.search(query, {
      maxResults: 1
  });

  return response.results.map(result => ({
      title: result.title,
      url: result.url,
      content: result.content
  }));
}