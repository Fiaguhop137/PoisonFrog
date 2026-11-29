import * as firebase from "./firebase.js";
import * as dom from "./dom.js";
let cachedAuthorNames={};
export async function displayMessages(items,messagesDiv,prepend=false){
    const fragment=document.createDocumentFragment();
    let previousMessage=null;
    let oldEl=null;
    for(const message of items){
        const div=document.createElement("div");
        const time=message.timestamp?.toDate?.().toLocaleString([],{dateStyle:'short',timeStyle:'short'})??"Unknown time";
        const sameAuthor=previousMessage&&message.author===previousMessage.author;
        const closeTimes=previousMessage&&previousMessage.timestamp&&message.timestamp&&message.timestamp.toDate()-previousMessage.timestamp.toDate()<=1*60*1000;
        const sameMessage=previousMessage&&message.message.trim()===previousMessage.message.trim();
        if(!sameAuthor||!closeTimes){
            if(message.author){
                let authorName=message.author;
                if(cachedAuthorNames[authorName]){authorName=cachedAuthorNames[authorName];}
                else{
                    await firebase.read(`frogs/${authorName}`).then(userData=>{
                        if(userData&&userData.username){authorName=userData.username};
                    }).catch(error=>console.error("Error fetching user data:",error));
                    cachedAuthorNames[message.author]=authorName;
                }
                dom.safeElementAdd(div,"span","authorName",(authorName||"null"));
                dom.safeElementAdd(div,"small","timestamp",time);
                dom.safeElementAdd(div,"br","","");
            };
        };
        if(sameMessage&&oldEl&&sameAuthor&&closeTimes){
            if(oldEl.textContent.startsWith("(x")){
                const count=parseInt(oldEl.textContent.slice(2,-1));
                oldEl.textContent=`(x${count+1})`;
            }
            else{oldEl.textContent="(x2)";}
        }else{
            dom.safeElementAdd(div,"span","message",message.message);
            oldEl=dom.safeElementAdd(div,"small","message","");
        };
        fragment.appendChild(div);
        previousMessage=message;
    };
    if(prepend){messagesDiv.prepend(fragment);}
    else{messagesDiv.appendChild(fragment);};
};
