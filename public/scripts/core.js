import * as firebase from "./firebase.js";
import * as login from "./login.js";
import * as sidebar from "./sidebar.js";
firebase.load();
let currentUser=null;
firebase.onLogin(user=>{
    currentUser=user;
    if(user){loadInterface();}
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
export async function loadInterface(){
    try{
        const user=await firebase.getCurrentUser();
        const profile=user?.uid?await firebase.read(`frogs/${user.uid}`):null;
        themeLink.href=`themes/${profile?.preferredTheme||"toxic"}.css`;
    }catch(e){
        console.error("Error loading preferred theme: ",e,". Defaulting to toxic.");
        themeLink.href="themes/toxic.css";
    };
    const body=document.getElementById("body");
    body.innerHTML=`
        <div id="sidebar"></div>
        <div id="ribbits"></div>
    `;
    await sidebar.load();
};
