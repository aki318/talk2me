// const URL = "http://localhost:8000/chat";
const URL = "https://talk2me-swart.vercel.app/chat";

let input = document.querySelector("#user_input");
const askBtn = document.querySelector("#ask_btn");

const threadId = Date.now().toString(36) + Math.random().toString(36).substring(2,8);

const chatContainer = document.querySelector("#chat-container");

input?.addEventListener("keyup", handleEnter);
askBtn?.addEventListener("click",handleAsk);

const loading = document.createElement('div');
loading.className='my-6 animat-pluse';
loading.textContent='Thinging...'

async function generate(prompt){
    const msg = document.createElement('div');
    msg.className = "my-6 bg-neutral-800 p-3 rounded-xl ml-auto max-w-fit";
    msg.textContent = prompt;

    chatContainer?.appendChild(loading)

    input.value = '';

    chatContainer?.appendChild(msg)

    const llmResp = await callServer(prompt)
    
    const llmMsg = document.createElement('div');
    llmMsg.className = "max-w-fit pl-30";
    llmMsg.textContent = llmResp;

    loading.remove();

    chatContainer?.appendChild(llmMsg)
}

async function callServer(inputText){
    try{
        const response = await fetch(URL,{
            method:"POST",
            headers:{
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                    threadId,
                    message: inputText
                })
        })

        // console.log(response)
        // return;
        if(!response.ok){
            throw new Error("Error in generating response")
        }

        const data = await response.json();

        return data.message;
        // console.log(data.message);
    }
    catch (error) {
        console.log(error.message);
    }
}

function handleAsk(e){
    let text = input?.value.trim();

    if(!text){
        return;
    }

    generate(text)
}

function handleEnter(e){
    if(e.key == "Enter"){
        let text = input?.value.trim();

        if(!text){
            return;
        }
        
        generate(text)
    }
}