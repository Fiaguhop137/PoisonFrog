import * as login from "./login.js";
import * as firebase from "./firebase.js";
import * as sidebar from "./sidebar.js";
import * as dom from "./dom.js";
export async function showPond(pondId,container){;
    const pondsDiv=document.getElementById("ponds");
    if(!pondsDiv){console.error("Ponds div not found");return;}
    const pond=await firebase.read(`ponds/${pondId}`);
    const waterlilies=await firebase.readCollection(`ponds/${pondId}/waterlilies`);
    const lilyPads=await firebase.readCollection(`ponds/${pondId}/lilyPads`);
    if(!pond){console.error("Pond not found");return;}
    const isLotus=(await login.getCurrentUser()).uid===pond.lotus;
    if(isLotus){console.log("User is the lotus of this pond");}
    let compiler=`<div id="pondDetails">
            <h2>${pond.name}</h2>
            <button id="viewWaterlilies">${waterlilies.length||"No"} Waterlilies</button>`;
    if(isLotus){compiler+=`<button id="addWaterlily">Add Waterlily</button>`;}
    compiler+=`<p>${lilyPads?.length||"No"} Lily Pads</p>`;
    if(isLotus){compiler+=`<button id="addLilyPad">Add Lily Pad</button>`;}
    for(const lilyPad of lilyPads||[]){
        compiler+=`<button class="lilyPad" data-id="${lilyPad.id}">${lilyPad.name}</button>`;
    }
    if(isLotus){compiler+=`<button class="warning" id="deletePond">Delete Pond</button>`;}
    compiler+=`<button id="backToPonds">Back to Ponds</button></div>`;
    container.innerHTML=compiler;
    const viewWaterliliesButton=document.getElementById("viewWaterlilies");
    viewWaterliliesButton.addEventListener("click",async()=>{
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
        dom.addCloseEventListener(waterliliesDialog);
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
                        createdAt:firebase.getTimestamp()
                    });
                    console.log("Lily Pad created successfully:",lilyPadName);
                    const errorMessage=lilyPadCreationDialog.querySelector("#errorMessage");
                    errorMessage.textContent="";
                    const successMessage=lilyPadCreationDialog.querySelector("#successMessage");
                    successMessage.textContent=`Lily Pad created successfully!`;
                    lilyPadCreationDialog.close();
                    lilyPadCreationDialog.remove();
                    await showPond(pondId,container);
                }catch(error){
                    console.error("Error creating Lily Pad:",error);
                    createButton.disabled=false;
                };
            });
            dom.addCloseEventListener(lilyPadCreationDialog);
            lilyPadCreationDialog.showModal();
        });
    }catch(e){console.log("Not lotus, skipping addLilyPad button setup.");}
    const backButton=document.getElementById("backToPonds");
    backButton.addEventListener("click",()=>sidebar.load());
};
export async function load(container){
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
        pondDiv.addEventListener("click",()=>{showPond(pond.id,container)});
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
                    lotus:(await login.getCurrentUser()).uid
                });
                const errorMessage=pondCreationDialog.querySelector("#errorMessage");
                errorMessage.textContent="";
                const successMessage=pondCreationDialog.querySelector("#successMessage");
                successMessage.textContent=`Pond created successfully!`;
                pondCreationDialog.close();
                pondCreationDialog.remove();
                await ponds.load(container);
            }catch(error){
                console.error("Error creating pond:",error);
                createButton.disabled=false;
            };
        });
        dom.addCloseEventListener(pondCreationDialog);
        pondCreationDialog.showModal();
    });
};
