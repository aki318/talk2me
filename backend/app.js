import dotenv from "dotenv"

dotenv.config()

import {tavily} from "@tavily/core";

const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY});

import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function main() {
  const chatCompletion  = await getGroqChatCompletion();
  const chatCompletion2 = await getGroqChatCompletion();

  // Print the completion returned by the LLM.
  console.log(chatCompletion.choices[0]?.message || "");

  const toolCalls = chatCompletion.choices[0]?.message?.tool_calls;

  if(!toolCalls){
    console.log(`Assistant: ${completions.choices[0]?.message.content}`)

    return;
  }

  for(var tool of toolCalls){
    console.log(`Tool: ${tool}`);

    const functionName   = tool.function.name;
    const functionParams = tool.function.arguments;

    if(functionName == 'webSearch'){
      const toolResult = await webSearch(JSON.parse(functionParams));

      console.log("Tool Result ",toolResult);
    }
  }
}

export async function getGroqChatCompletion() {
  return groq.chat.completions.create({
    temperature: 0,
    model: "openai/gpt-oss-20b",
    // top_p:'',
    // stop:'5',
    // max_completion_tokens:1000,
    // frequency_penalty:1, -- value should be between -2 to 2
    // presence_penalty:1, -- value should be between -2 to 2
    // response_format:{"type":"json_object"},

    messages: [
      {
        role: "system",
        content: `You are smart personal assistant who answer the asked questions.
        You have access to following tolls:
        1. searchWeb // search the latest information and realtiem data on internet
        `,
      },
      {
        role: "user",
        content: `When was iphone 16 launched?`,
      },
    ],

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
              // "location": {
              //   "type": "string",
              //   "description": "City and state, e.g. San Francisco, CA"
              // },
              // "unit": {
              //   "type": "string",
              //   "enum": ["celsius", "fahrenheit"]
              // }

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
}

main().catch(console.error);

async function webSearch({query}) {
  console.log("Calling web search tool...")

  // const response = await tvly.search(query);
  // const response = await tvly.search(query,{maxResults:1});
  // maxResults parameter is optional. Tavil will return as many result as value specified in maxResult.

  const response = await tvly.search(query);

  const finalResult = response.results.map(result => result.content).join('\n\n');

  console.log('Response: ', response);

  return finalResult;
}