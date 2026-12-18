import * as dom from "./dom.js";
import * as firebase from "./firebase.js";
export async function load(){
    const settingsDialog=document.createElement("dialog");
    settingsDialog.classList.add("dialog");
    settingsDialog.innerHTML=`
        <h2>Settings</h2>
        <button class="button" id="accessibility">Accessibility</button>
        <button class="button closeButton">Close</button>
    `;
    document.body.appendChild(settingsDialog);
    const accessibilitySettingsButton=settingsDialog.querySelector("#accessibility");
    accessibilitySettingsButton.addEventListener("click",async ()=>{
        const themes=await fetch("themes/index.json").then(res=>res.json()).then(data=>data.themes);
        settingsDialog.innerHTML=`
            <h2>Accessibility Settings</h2>
            <label for="theme">Theme:</label>
            <div id="themes"></div>
            <button class="button closeButton">Close</button>
        `;
        const themeContainer=settingsDialog.querySelector("#themes");
        for(const theme of themes){
            const button=document.createElement("button");
            button.classList.add("button");
            button.textContent=theme;
            const themeLink=document.getElementById("themeLink");
            button.addEventListener("click",async ()=>{
                try{
                    const user=await firebase.getCurrentUser();
                    if(!user?.uid) return;
                    await firebase.create("frogs",user.uid,{preferredTheme:theme});
                    themeLink.href=`themes/${theme}.css`;
                }catch(error){
                    console.error("Error saving preferred theme:",error);
                }
            });
            themeContainer.appendChild(button);
        }
        dom.addCloseEventListener(settingsDialog);
    });
    dom.addCloseEventListener(settingsDialog);
    settingsDialog.showModal();
};
