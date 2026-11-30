import * as firebase from "./firebase.js";
import * as dom from "./dom.js";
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
                dom.safeElementAdd(div,"span","authorName",(authorName||"null"));
                dom.safeElementAdd(div,"small","timestamp",time);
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
            dom.safeElementAdd(div,"span","message",messageText);
            oldSmallEl=dom.safeElementAdd(div,"small","message","");
        };
        fragment.appendChild(div);
        previousMessage=message;
    };
    if(prepend){messagesDiv.prepend(fragment);}
    else{messagesDiv.appendChild(fragment);};
};
