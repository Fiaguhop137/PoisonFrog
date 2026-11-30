import * as firebase from "./firebase.js";
import * as login from "./login.js";
import * as sidebar from "./sidebar.js";
import * as ribbits from "./ribbits.js";
const PAGE_SIZE=20;
let cursor=null;
let loading=false;
let hasMore=true;
let sendButton,messageText,messagesDiv;
firebase.load();
let currentUser=null;
firebase.onLogin(user=>{
    currentUser=user;
    if(user){loadChat();}
    else{login.load();}
});
const cssLink=document.createElement("link");
cssLink.rel="stylesheet";
cssLink.href="themes/style.css";
document.head.appendChild(cssLink);
const themeLink=document.createElement("link");
themeLink.rel="stylesheet";
themeLink.href="themes/toxic.css";
themeLink.id="themeLink";
document.head.appendChild(themeLink);
// split thing into like chat.js or smth so core stays clean
async function loadMessages(older=false){
    if(loading||(!hasMore&&older))return;
    loading=true;
    const previousScrollHeight=messagesDiv.scrollHeight;
    try{
        const page=await firebase.getReadable("ribbits",PAGE_SIZE,older?cursor:null);
        if(!older){messagesDiv.replaceChildren();};
        await ribbits.displayMessages(page.items.reverse(),messagesDiv,older);
        cursor=page.nextCursor;
        hasMore=!!cursor;
        if(older){messagesDiv.scrollTop=messagesDiv.scrollHeight-previousScrollHeight;}
        else{messagesDiv.scrollTop=messagesDiv.scrollHeight;};
    }
    catch(error){console.error("Error loading messages:",error);}
    finally{loading=false;};
};
async function sendMessage(message){
    if(!message.trim()||!currentUser)return;
    sendButton.disabled=true;
    try{
        await firebase.write("ribbits",{
            author:currentUser.uid,
            message:message,
            timestamp:firebase.getTimestamp()
        });
        console.log("Message sent successfully:",message);
        messageText.value="";
        await loadMessages();
    }
    catch(error){console.error("Error sending message:",error);}
    finally{sendButton.disabled=false;};
};
async function loadChat(){
    try{
        const user=await firebase.getCurrentUser();
        const profile=user?.uid?await firebase.read(`frogs/${user.uid}`):null;
        themeLink.href=`themes/${profile?.preferredTheme||"toxic"}.css`;
    }catch(e){
        console.error("Error loading preferred theme:",e,". Defaulting to toxic.");
        themeLink.href="themes/toxic.css";
    };
    const body=document.getElementById("body");
    body.innerHTML=`
        <div id="sidebar"></div>
        <div id="ribbits"></div>
        <textarea placeholder="Enter your ribbit here..." id="ribbit" style="resize:none !important;"></textarea>
        <button id="send">Send</button>
    `;
    await sidebar.load();
    sendButton=document.getElementById("send");
    messageText=document.getElementById("ribbit");
    messagesDiv=document.getElementById("ribbits");
    messagesDiv.addEventListener("scroll",()=>{
        if(messagesDiv.scrollTop===0&&hasMore&&!loading){loadMessages(true);};
    });
    sendButton.addEventListener("click",()=>sendMessage(messageText.value));
    messageText.addEventListener("keydown",(e)=>{
        if(e.key==="Enter"&&!e.shiftKey){
            e.preventDefault();
            sendMessage(messageText.value);
        };
    });
    await loadMessages();
    while(messagesDiv.scrollHeight<=messagesDiv.clientHeight&&hasMore){await loadMessages(true);};
    await firebase.onNew("ribbits",async()=>{if(messagesDiv.scrollTop+messagesDiv.clientHeight>=messagesDiv.scrollHeight-10){await loadMessages();};});
};
