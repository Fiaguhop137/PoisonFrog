import * as firebase from "./firebase.js";
import * as dom from "./dom.js";
const PAGE_SIZE=20;
let cursor=null;
let loading=false;
let hasMore=true;
let sendButton,messageText,messagesDiv;
let cachedAuthorNames={};
export async function displayMessages(items,messagesDiv,prepend=false){
    const fragment=document.createDocumentFragment();
    let previousMessage=null;
    let oldSmallEl=null;
    for(const message of items){
        const div=document.createElement("div");
        const time=message.timestamp?.toDate?.().toLocaleString([],{dateStyle:'short',timeStyle:'short'})??"now";
        const authorId=typeof message.author==="string"?message.author.trim():"";
        const sameAuthor=previousMessage&&authorId===previousMessage.author;
        const closeTimes=previousMessage&&previousMessage.timestamp&&message.timestamp&&message.timestamp.toDate()-previousMessage.timestamp.toDate()<=1*60*1000;
        const messageText=typeof message.message==="string"?message.message:"";
        const previousText=typeof previousMessage?.message==="string"?previousMessage.message:"";
        const sameMessage=previousMessage&&messageText.trim()===previousText.trim();
        if(!sameAuthor||!closeTimes){
            if(authorId){
                let authorName=authorId;
                if(cachedAuthorNames[authorName]){authorName=cachedAuthorNames[authorName];}
                else{
                    await firebase.read(`frogs/${authorName}`).then(userData=>{
                        if(userData&&userData.username){authorName=userData.username};
                    }).catch(error=>console.error("Error fetching user data:",error));
                    cachedAuthorNames[authorId]=authorName;
                }
                dom.safeElementAdd(div,"span","",(authorName||"null"),"authorName");
                dom.safeElementAdd(div,"small","",time,"timestamp");
                dom.safeElementAdd(div,"br","","");
            };
        };
        if(sameMessage&&oldSmallEl&&sameAuthor&&closeTimes){
            if(oldSmallEl.textContent.startsWith("(x")){
                const count=parseInt(oldSmallEl.textContent.slice(2,-1));
                oldSmallEl.textContent=`(x${count+1})`;
            }
            else{oldSmallEl.textContent="(x2)";}
        }else{
            dom.safeElementAdd(div,"span","",messageText,"message");
            oldSmallEl=dom.safeElementAdd(div,"small","","","message");
        };
        fragment.appendChild(div);
        previousMessage=message;
    };
    if(prepend){messagesDiv.prepend(fragment);}
    else{messagesDiv.appendChild(fragment);};
};
export async function loadMessages(older=false){
    if(loading||(!hasMore&&older))return;
    loading=true;
    const previousScrollHeight=messagesDiv.scrollHeight;
    try{
        const page=await firebase.getReadable("ribbits",PAGE_SIZE,older?cursor:null);
        if(!older){messagesDiv.replaceChildren();};
        await displayMessages(page.items.reverse(),messagesDiv,older);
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
    if(!message.trim()||!user)return;
    sendButton.disabled=true;
    try{
        await firebase.write(place,{
            author:user.uid,
            message:message,
            timestamp:firebase.getTimestamp()
        });
        console.log("Message sent successfully:",message);
        await loadMessages();
    }
    catch(error){console.error("Error sending message:",error);}
    finally{sendButton.disabled=false;};
};
export async function load(){
    sendButton=document.getElementById("send");
    messageText=document.getElementById("ribbit");
    messagesDiv=document.getElementById("ribbits");
    messagesDiv.addEventListener("scroll",()=>{
        if(messagesDiv.scrollTop===0&&hasMore&&!loading){loadMessages(true);};
    });
    sendButton.addEventListener("click",async ()=>await sendMessage(messageText.value,"ribbits"));
    messageText.addEventListener("keydown",async (e)=>{
        if(e.key==="Enter"&&!e.shiftKey){
            e.preventDefault();
            await sendMessage(messageText.value,"ribbits");
        };
    });
    await loadMessages();
    while(messagesDiv.scrollHeight<=messagesDiv.clientHeight&&hasMore){await loadMessages(true);};
    await firebase.onNew("ribbits",async()=>{if(messagesDiv.scrollTop+messagesDiv.clientHeight>=messagesDiv.scrollHeight-10){await loadMessages();};});
};
