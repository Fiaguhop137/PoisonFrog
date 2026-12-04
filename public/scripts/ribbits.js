import * as firebase from "./firebase.js";
import * as dom from "./dom.js";
const PAGE_SIZE=20;
let cursor=null;
let loading=false;
let hasMore=true;
let sendButton,messageText,messagesDiv,unNullify=[];
let cachedAuthorNames={};
export async function displayMessages(items){
    const fragment=document.createDocumentFragment();
    let previousMessage=null;
    let oldSmallEl=null;
    for(const message of items){
        const div=document.createElement("div");
        const authorId=message.author.trim();
        let sameAuthor=false;
        let closeTimes=false;
        let sameMessage=false;
        const messageText=message.message;
        if(previousMessage){
            sameAuthor=previousMessage&&authorId===previousMessage.author;
            closeTimes=message.timestamp&&previousMessage&&previousMessage.timestamp&&(message.timestamp.toDate()-previousMessage.timestamp.toDate()<=1*60*1000||new Date()-previousMessage.timestamp.toDate()<=1*60*1000);
            const previousText=previousMessage.message;
            sameMessage=previousMessage&&messageText.trim()===previousText.trim();
        }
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
                // is this excessive? yes. should i change it? perhaps. will i change it? no. do i enjoy being difficult? most certainly. 
                dom.safeElementAdd(div,"span","",(authorName||"null"),"authorName");
                const timestampEl=dom.safeElementAdd(div,"small","",null,"timestamp");
                timestampEl.textContent=message.timestamp?.toDate?.().toLocaleString([],{dateStyle:'short',timeStyle:'short'})??"";
                if(timestampEl.textContent===""){timestampEl.textContent=new Date().toLocaleString([],{dateStyle:'short',timeStyle:'short'});};
                // okay the other ones were reasonable but this one has no excuse. im literally trying to prevent xss on a hardcoded line break
                dom.safeElementAdd(div,"br","","");
            };
        };
        if(sameMessage&&oldSmallEl&&sameAuthor&&closeTimes){
            const oldContent=oldSmallEl.textContent;
            // update the count in the small element if it already exists
            if(oldContent.startsWith("(x")&&oldContent.endsWith(")")&&oldContent.length>3){oldSmallEl.textContent=`(x${parseInt(oldSmallEl.textContent.slice(2,-1))+1})`;}
            // otherwise create a new small element with (x2)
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
export async function loadMessages(older=false){
    if(loading||(!hasMore&&older))return;
    loading=true;
    const previousScrollHeight=messagesDiv.scrollHeight;
    try{
        const page=await firebase.getReadable("ribbits",PAGE_SIZE,older?cursor:null);
        if(!older){messagesDiv.replaceChildren();};
        const newFragment=await displayMessages(page.items.reverse());
        if(older){messagesDiv.prepend(newFragment);}
        else{messagesDiv.appendChild(newFragment);};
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
    await firebase.onNew("ribbits",async()=>{
        const wasAtBottom=messagesDiv.scrollTop+messagesDiv.clientHeight>=messagesDiv.scrollHeight-10;
        if(wasAtBottom){await loadMessages();};
    });
};
