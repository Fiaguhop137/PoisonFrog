import * as login from "./login.js";
import * as firebase from "./firebase.js";
import * as settings from "./settings.js";
export async function showPond(pondId){
    const sidebar=document.getElementById("sidebar");
    const pondsDiv=document.getElementById("ponds");
    if(!pondsDiv){console.error("Ponds div not found");return;}
    const pond=await firebase.read(`ponds/${pondId}`);
    if(!pond){console.error("Pond not found");return;}
    const isLotus=(await login.getCurrentUser()).uid===pond.lotus;
    console.log("Is lotus:",isLotus);
    let compiler=`<div id="pondDetails">
            <h2>${pond.name}</h2>
            <button id="viewWaterlilies">${pond.waterlilies.length||"No"} Waterlilies</button>`;
    
    if(isLotus){compiler+=`<button id="addWaterlily">Add Waterlily</button>`;}
    compiler+=`<p>${pond.lilyPads?.length||"No"} Lily Pads</p>`;
    if(isLotus){compiler+=`<button id="addLilyPad">Add Lily Pad</button>`;}
    for(const lilyPad of pond.lilyPads||[]){
        compiler+=`<button class="lilyPad" data-id="${lilyPad.id}">${lilyPad.name}</button>`;
    }
    if(isLotus){compiler+=`<button class="warning" id="deletePond">Delete Pond</button>`;}
    compiler+=`<button id="backToPonds">Back to Ponds</button></div>`;
    sidebar.innerHTML=compiler;
    const viewWaterliliesButton=document.getElementById("viewWaterlilies");
    viewWaterliliesButton.addEventListener("click",async()=>{
        const waterlilies=pond.waterlilies||[];
        const waterliliesDialog=document.createElement("dialog");
        waterliliesDialog.innerHTML=`
            <h2>Waterlilies in ${pond.name}</h2>
            <div id="waterliliesList"></div>
            <button id="close">Close</button>
        `;
        document.body.appendChild(waterliliesDialog);
        const waterliliesList=waterliliesDialog.querySelector("#waterliliesList");
        if(waterlilies.length===0){
            const noWaterliliesMessage=document.createElement("p");
            noWaterliliesMessage.textContent="No waterlilies in this pond.";
            waterliliesList.appendChild(noWaterliliesMessage);
        }
        waterlilies.forEach(waterlily=>{
            const waterlilyElement=document.createElement("p");
            waterlilyElement.textContent=waterlily;
            waterliliesList.appendChild(waterlilyElement);
        });
        addCloseEventListener(waterliliesDialog);
        waterliliesDialog.showModal();
    });
    try{
        const addWaterlilyButton=document.getElementById("addWaterlily");
        //lowkey too lazy rn do this later
    }catch(e){console.log("Not lotus, skipping addWaterlily button setup.");}
    try{
        const addLilyPadButton=document.getElementById("addLilyPad");
        addLilyPadButton.addEventListener("click",async()=>{
            const lilyPadCreationDialog=document.createElement("dialog");
            lilyPadCreationDialog.innerHTML=`
                <h2>Add a new Lily Pad to ${pond.name}</h2>
                <input type="text" placeholder="Lily Pad name" id="lilyPadName"/>
                <button id="create">Create</button>
                <button id="close">Cancel</button>
                <p class="error" id="errorMessage"></p>
                <p class="success" id="successMessage"></p>
            `;
            document.body.appendChild(lilyPadCreationDialog);
            const createButton=lilyPadCreationDialog.querySelector("#create");
            createButton.addEventListener("click",async()=>{
                createButton.disabled=true;
                const lilyPadName=lilyPadCreationDialog.querySelector("#lilyPadName").value.trim();
                if(!lilyPadName){
                    const errorMessage=lilyPadCreationDialog.querySelector("#errorMessage");
                    errorMessage.textContent="Lily Pad name cannot be empty.";
                    createButton.disabled=false;
                    return;
                };
                if(lilyPadName.length>64){
                    const errorMessage=lilyPadCreationDialog.querySelector("#errorMessage");
                    errorMessage.textContent="Lily Pad name cannot exceed 64 characters.";
                    createButton.disabled=false;
                    return;
                };
                try{
                    await firebase.write(`ponds/${pondId}/lilyPads`,{
                        name:lilyPadName,
                        createdAt:firebase.getTimestamp(),
                        id:firebase.generateId()
                    });
                    console.log("Lily Pad created successfully:",lilyPadName);
                    const errorMessage=lilyPadCreationDialog.querySelector("#errorMessage");
                    errorMessage.textContent="";
                    const successMessage=lilyPadCreationDialog.querySelector("#successMessage");
                    successMessage.textContent=`Lily Pad created successfully!`;
                    lilyPadCreationDialog.close();
                    lilyPadCreationDialog.remove();
                    await showPond(pondId);
                }catch(error){
                    console.error("Error creating Lily Pad:",error);
                    createButton.disabled=false;
                };
            });
            addCloseEventListener(lilyPadCreationDialog);
            lilyPadCreationDialog.showModal();
        });
    }catch(e){console.log("Not lotus, skipping addLilyPad button setup.");}
    const backButton=document.getElementById("backToPonds");
    backButton.addEventListener("click",()=>load());
};
export async function loadPonds(container){
    container.innerHTML="";
    const uid=(await login.getCurrentUser()).uid;
    console.log("Loading ponds...");
    let ponds;
    try{
        ponds=await firebase.getMyPonds(uid);
        console.log("Ponds loaded:",ponds);
    }catch(error){
        console.error("Error loading ponds:",error);
    }
    ponds.forEach(pond=>{
        const pondDiv=document.createElement("div");
        pondDiv.classList.add("pond");
        pondDiv.textContent=pond.data().name;
        pondDiv.addEventListener("click",()=>{showPond(pond.id)});
        container.appendChild(pondDiv);
    });
    container.insertAdjacentHTML("beforeend",`<button id="createPond">Create Pond</button>`);
    const createPondButton=container.querySelector("#createPond");
    createPondButton.addEventListener("click",async()=>{
        const pondCreationDialog=document.createElement("dialog");
        pondCreationDialog.innerHTML=`
            <h2>Create a new pond</h2>
            <input type="text" placeholder="Pond name" id="pondName"/>
            <button id="create">Create</button>
            <button id="close">Cancel</button>
            <p class="error" id="errorMessage"></p>
            <p class="success" id="successMessage"></p>
        `;
        document.body.appendChild(pondCreationDialog);
        const createButton=pondCreationDialog.querySelector("#create");
        createButton.addEventListener("click",async()=>{
            createButton.disabled=true;
            const pondName=pondCreationDialog.querySelector("#pondName").value.trim();
            if(!pondName){
                const errorMessage=pondCreationDialog.querySelector("#errorMessage");
                errorMessage.textContent="Pond name cannot be empty.";
                createButton.disabled=false;
                return;
            };
            if(pondName.length>64){
                const errorMessage=pondCreationDialog.querySelector("#errorMessage");
                errorMessage.textContent="Pond name cannot exceed 64 characters.";
                createButton.disabled=false;
                return;
            };
            try{
                await firebase.write("ponds",{
                    name:pondName,
                    createdAt:firebase.getTimestamp(),
                    lotus:(await login.getCurrentUser()).uid,
                    waterlilies:[],
                    lilyPads:[]
                });
                const errorMessage=pondCreationDialog.querySelector("#errorMessage");
                errorMessage.textContent="";
                const successMessage=pondCreationDialog.querySelector("#successMessage");
                successMessage.textContent=`Pond created successfully!`;
                pondCreationDialog.close();
                pondCreationDialog.remove();
                await loadPonds(container);
            }catch(error){
                console.error("Error creating pond:",error);
                createButton.disabled=false;
            };
        });
        addCloseEventListener(pondCreationDialog);
        pondCreationDialog.showModal();
    });
};
export async function load(){
    const sidebar=document.getElementById("sidebar");
    const user=await login.getCurrentUser();
    sidebar.innerHTML=`
        <div id="ponds"></div>
        <div id="userInfo">
            <p id="username">${user?.displayName||"Not logged in"}</p>
            <button id="logout">Logout</button>
            <button id="settings">Settings</button>
        </div>
    `;
    const pondsDiv=document.getElementById("ponds");
    try{
        await loadPonds(pondsDiv);
    }catch(error){
        console.error("Failed to load ponds:",error);
        pondsDiv.textContent="Failed to load ponds.";
        const createButton=document.createElement("button");
        createButton.textContent="Create Pond";
        createButton.addEventListener("click",()=>loadPonds(pondsDiv));
        pondsDiv.appendChild(createButton);
    }
    const logoutButton=document.getElementById("logout");
    logoutButton.addEventListener("click",async()=>await login.logout());
    const settingsButton=document.getElementById("settings");
    settingsButton.addEventListener("click",async()=>await settings.load());
};
export function addCloseEventListener(dialog){
    const closeButton=dialog.querySelector("#close");
    if(closeButton){
        closeButton.addEventListener("click",()=>{
            dialog.close();
            dialog.remove();
        });
    }
};
