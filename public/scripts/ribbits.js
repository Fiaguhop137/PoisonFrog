import * as firebase from "./firebase.js";
import * as dom from "./dom.js";
//im pretty sure you can declare variables in one line but im too lazy to google it
const pageSize=20;
let cursor=null;
let loading=false;
let scrollAmount=0;
let hasMore=true;
//im not a hypocrit okay i know you can empty declare them i just wasnt sure if you could also assign them in the same line
let sendButton,messageText,messagesDiv;
//this function, called displayMessages, DISPLAYS MESSAGES. revolutionary, i know
export async function displayMessages(items){
    const fragment=document.createDocumentFragment();
    let previousMessage=null;
    let oldSmallEl=null;
    //whats the difference between for and forEach? i dont know, but forEach doesnt work with await so im using for. also i like for better anyway its more normal feeling
    for(const message of items){
        const div=document.createElement("div");
        const authorId=String(message.author??"").trim();
        let sameAuthor=false;
        let closeTimes=false;
        let sameMessage=false;
        const messageText=message.message;
        if(previousMessage){
            sameAuthor=previousMessage&&authorId.trim()===previousMessage.author.trim();
            closeTimes=message.timestamp!==null&&previousMessage!==null&&previousMessage.timestamp!==null&&message?.timestamp?.toMillis()-previousMessage?.timestamp?.toMillis()<=1*60*1000;
            closeTimes=closeTimes||new Date()-previousMessage?.timestamp?.toMillis()<=1*60*1000;
            const previousText=previousMessage.message;
            sameMessage=previousMessage&&messageText.trim()===previousText.trim();
        }
        //this is to check if this message and last message are similar enough that we should group them
        if(!sameAuthor||!closeTimes){
            if(authorId){
                let authorName=authorId;
                authorName=await firebase.getUserById(authorId);
                //is this excessive? yes. should i change it? perhaps. will i change it? no. do i enjoy being difficult? most certainly. 
                dom.safeElementAdd(div,"span","",(authorName||"null"),"authorName");
                const timestampEl=dom.safeElementAdd(div,"small","",null,"timestamp");
                timestampEl.textContent=message.timestamp?.toDate?.().toLocaleString([],{dateStyle:'short',timeStyle:'short'})??"";
                if(timestampEl.textContent===""){timestampEl.textContent=new Date().toLocaleString([],{dateStyle:'short',timeStyle:'short'});};
                //okay the other ones were reasonable but this one has no excuse. im literally trying to prevent xss on a hardcoded line break
                dom.safeElementAdd(div,"br","","");
            };
        };
        if(sameMessage&&oldSmallEl&&sameAuthor&&closeTimes){
            const oldContent=oldSmallEl.textContent;
            //update the count in the small element if it already exists
            if(oldContent.startsWith("(x")&&oldContent.endsWith(")")&&oldContent.length>3){oldSmallEl.textContent=`(x${parseInt(oldSmallEl.textContent.slice(2,-1))+1})`;}
            //otherwise create a new small element with (x2)
            else{oldSmallEl.textContent="(x2)";}
        }else{
            dom.safeElementAdd(div,"span","",messageText,"message");
            oldSmallEl=dom.safeElementAdd(div,"small","","","message");
        };
        fragment.appendChild(div);
        previousMessage=message;
    };
    return fragment;
};
export async function loadMessages(location,older=false){
    if(loading||(!hasMore&&older)){return;};
    loading=true;
    const previousScrollHeight=messagesDiv.scrollHeight;
    try{
        //so basically load more if this is the first page so it creates the scroll bar but not on later ones cuz you only need it the first time
        const page=await firebase.getReadable(location,pageSize*((older?0:scrollAmount)+1),older?cursor:null);
        if(messagesDiv.scrollHeight<=messagesDiv.clientHeight){scrollAmount+=1;};
        //this is awaited so if you put it after the messagesDiv update itll flicker and this somehow took me 3 days to figure out
        const newFragment=await displayMessages(page.items.reverse());
        if(older){messagesDiv.prepend(newFragment);}
        else{messagesDiv.replaceChildren(newFragment);};
        cursor=page.nextCursor;
        hasMore=!!cursor;
        if(older){messagesDiv.scrollTop=messagesDiv.scrollHeight-previousScrollHeight;}
        else{messagesDiv.scrollTop=messagesDiv.scrollHeight;};
    }
    catch(error){console.error("Error loading messages:",error);}
    finally{loading=false;};
};
export async function sendMessage(message,place){
    messageText.value="";
    const user=await firebase.getCurrentUser();
    if(!message.trim()||!user){return;};
    sendButton.disabled=true;
    try{
        await firebase.write(place,{
            author:user.uid,
            message:message,
            //a (wait for it) TIMESTAMP! (the timestamp kind)
            timestamp:firebase.getTimestamp()
        });
        console.log("Message sent successfully:",message);
    }
    catch(error){console.error("Error sending message:",error);}
    finally{sendButton.disabled=false;};
};
export async function load(pondId,lilyPadId){
    cursor=null;
    loading=false;
    scrollAmount=0;
    hasMore=true;
    const ribbitsDiv=document.getElementById("ribbits");
    ribbitsDiv.innerHTML=`
        <div id="msgs"></div>
        <textarea placeholder="Enter your ribbit here..." id="ribbit" style="resize:none !important;"></textarea>
        <button class="button" id="send">Send</button>
    `;
    sendButton=document.getElementById("send");
    messageText=document.getElementById("ribbit");
    messagesDiv=document.getElementById("msgs");
    //100px tolerance for scrollTop because sometimes it doesnt get to exactly the bottom and i dont know why
    messagesDiv.addEventListener("scroll",()=>{
        const location=`ponds/${pondId}/lilyPads/${lilyPadId}/ribbits`;
        if(messagesDiv.scrollTop<=100&&hasMore&&!loading){loadMessages(location,true);};
    });
    sendButton.addEventListener("click",async ()=>await sendMessage(messageText.value,`ponds/${pondId}/lilyPads/${lilyPadId}/ribbits`));
    messageText.addEventListener("keydown",async (e)=>{
        if(e.key==="Enter"&&!e.shiftKey){
            e.preventDefault();
            await sendMessage(messageText.value,`ponds/${pondId}/lilyPads/${lilyPadId}/ribbits`);
        };
    });
    const location=`ponds/${pondId}/lilyPads/${lilyPadId}/ribbits`;
    await loadMessages(location);
    await firebase.onNew(`ponds/${pondId}/lilyPads/${lilyPadId}/ribbits`,async()=>{
        const wasAtBottom=messagesDiv.scrollTop+messagesDiv.clientHeight>=messagesDiv.scrollHeight-10;
        if(wasAtBottom){await loadMessages(location);};
    });
    while(messagesDiv.scrollHeight<=messagesDiv.clientHeight&&hasMore){
        await loadMessages(location,true);
        scrollAmount+=1;
        //why is your screen so tall ur so weird
        if(scrollAmount>10){console.log("User's screen is too tall, skipping loading of more messages.");break;};
    };
};
