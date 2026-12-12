import * as login from "./login.js";
import * as firebase from "./firebase.js";
import * as sidebar from "./sidebar.js";
import * as dom from "./dom.js";
import * as lilyPads from "./lilypads.js";
export async function showPond(pondId,container){
    container.innerHTML="";
    const pondsDiv=document.getElementById("ponds");
    if(!pondsDiv){console.error("Ponds div not found");return;}
    const pond=await firebase.read(`ponds/${pondId}`);
    const waterLilies=await firebase.readCollection(`ponds/${pondId}/waterLilies`);
    if(!pond){console.error("Pond not found");return;}
    const isLotus=(await login.getCurrentUser()).uid===pond.lotus;
    if(isLotus){console.log("User is the lotus of this pond");}
    const pondDetailsDiv=dom.safeElementAdd(container,"div","pondDetails","");
    dom.safeElementAdd(pondDetailsDiv,"h2","",pond.name);
    dom.safeElementAdd(pondDetailsDiv,"button","viewWaterLilies",`${waterLilies.length||"No"} Waterlilies`);
    if(isLotus){dom.safeElementAdd(pondDetailsDiv,"button","addWaterLily","Add Waterlily");};
    await lilyPads.load(pondId,container,pondDetailsDiv,pond,isLotus,showPond);
    if(isLotus){dom.safeElementAdd(pondDetailsDiv,"button","deletePond","Delete Pond");}
    dom.safeElementAdd(pondDetailsDiv,"button","backToPonds","Back to Ponds");
    const viewWaterLiliesButton=document.getElementById("viewWaterLilies");
    viewWaterLiliesButton.addEventListener("click",async()=>{
        const waterLiliesDialog=document.createElement("dialog");
        dom.safeElementAdd(waterLiliesDialog,"h2","",`Waterlilies in ${pond.name}`);
        dom.safeElementAdd(waterLiliesDialog,"div","waterLiliesList","");
        dom.safeElementAdd(waterLiliesDialog,"button","close","Close");
        document.body.appendChild(waterLiliesDialog);
        const waterLiliesList=waterLiliesDialog.querySelector("#waterLiliesList");
        if(waterLilies.length===0){
            const noWaterLiliesMessage=document.createElement("p");
            noWaterLiliesMessage.textContent="No waterlilies in this pond.";
            waterLiliesList.appendChild(noWaterLiliesMessage);
        }
        waterLilies.forEach(async (waterLily)=>{
            const frogName=await firebase.getUserById(waterLily.waterLily);
            const waterLilyElement=document.createElement("p");
            waterLilyElement.textContent=frogName;
            if(waterLily.waterLily===pond.lotus){
                const lotusElement=document.createElement("img");
                lotusElement.src="assets/lotus.svg";
                lotusElement.alt="Lotus";
                lotusElement.classList.add("lotusIcon");
                waterLilyElement.appendChild(lotusElement); 
            }
            waterLiliesList.appendChild(waterLilyElement);
        });
        dom.addCloseEventListener(waterLiliesDialog);
        waterLiliesDialog.showModal();
    });
    try{
        const addWaterLilyButton=document.getElementById("addWaterLily");
        addWaterLilyButton.addEventListener("click",()=>alert("coming soon"));
    }catch(e){console.log("Not lotus, skipping addWaterLily button setup.");};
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
                const pondId=await firebase.write("ponds",{
                    name:pondName,
                    createdAt:firebase.getTimestamp(),
                    lotus:(await login.getCurrentUser()).uid
                });
                await firebase.write(`ponds/${pondId}/waterLilies`,{
                    waterLily:(await login.getCurrentUser()).uid,
                    joinedAt:firebase.getTimestamp()
                });
                const errorMessage=pondCreationDialog.querySelector("#errorMessage");
                errorMessage.textContent="";
                const successMessage=pondCreationDialog.querySelector("#successMessage");
                successMessage.textContent=`Pond created successfully!`;
                pondCreationDialog.close();
                pondCreationDialog.remove();
                await load(container);
            }catch(error){
                console.error("Error creating pond:",error);
                createButton.disabled=false;
            };
        });
        dom.addCloseEventListener(pondCreationDialog);
        pondCreationDialog.showModal();
    });
};
