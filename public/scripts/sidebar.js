import * as login from "./login.js";
import * as ponds from "./ponds.js";
import * as settings from "./settings.js";
export async function load(){
    const sidebar=document.getElementById("sidebar");
    const user=await login.getCurrentUser();
    sidebar.innerHTML=`
        <div id="logo">
            <img class="logoImg" src="assets/poisonfrog_logo.png" alt="PoisonFrog Logo"/>
            <span class="logoText">PoisonFrog</span>
        </div>
        <div id="ponds"></div>
        <div id="userInfo">
            <p id="username"></p>
            <button id="logout">Logout</button>
            <button id="settings">Settings</button>
        </div>
    `;
    document.getElementById("username").textContent=user?.displayName||"Not logged in";
    const pondsDiv=document.getElementById("ponds");
    try{
        await ponds.load(pondsDiv);
    }catch(error){
        console.error("Failed to load ponds:",error);
        pondsDiv.textContent="Failed to load ponds.";
        const createButton=document.createElement("button");
        createButton.textContent="Create Pond";
        createButton.addEventListener("click",()=>ponds.load(pondsDiv));
        pondsDiv.appendChild(createButton);
    }
    const logoutButton=document.getElementById("logout");
    logoutButton.addEventListener("click",async()=>await login.logout());
    const settingsButton=document.getElementById("settings");
    settingsButton.addEventListener("click",async()=>await settings.load());
};
