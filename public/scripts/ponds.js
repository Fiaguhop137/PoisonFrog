import * as login from "./login.js";
import * as firebase from "./firebase.js";
import * as sidebar from "./sidebar.js";
import * as dom from "./dom.js";
import * as lilyPads from "./lilypads.js";
import * as waterLilies from "./waterLilies.js";
export async function showPond(pondId,container){
    container.innerHTML="";
    const pondsDiv=document.getElementById("ponds");
    if(!pondsDiv){console.error("Ponds div not found");return;}
    const pond=await firebase.read(`ponds/${pondId}`);
    if(!pond){console.error("Pond not found");return;}
    const isLotus=(await login.getCurrentUser()).uid===pond.lotus;
    if(isLotus){console.log("User is the lotus of this pond");}
    const pondDetailsDiv=dom.safeElementAdd(container,"div","pondDetails","");
    dom.safeElementAdd(pondDetailsDiv,"div","",pond.name,"pondName");
    await waterLilies.load(pondId,pondDetailsDiv,pond,isLotus);
    await lilyPads.load(pondId,container,pondDetailsDiv,pond,isLotus,showPond);
    if(isLotus){dom.safeElementAdd(pondDetailsDiv,"button","deletePond","Delete Pond","button");}
    dom.safeElementAdd(pondDetailsDiv,"button","backToPonds","Back to Ponds","button");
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
    }
    catch(error){console.error("Error loading ponds:",error);}
    ponds.forEach(pond=>{
        const pondDiv=document.createElement("div");
        pondDiv.classList.add("pond");
        pondDiv.textContent=pond.data().name;
        pondDiv.addEventListener("click",()=>{showPond(pond.id,container)});
        container.appendChild(pondDiv);
    });
    container.insertAdjacentHTML("beforeend",`<button class="button newPond">New Pond</button>`);
    const newPondButton=container.querySelector(".newPond");
    newPondButton.addEventListener("click",async()=>{
        const pondCreationDialog=document.createElement("dialog");
        pondCreationDialog.classList.add("dialog");
        pondCreationDialog.innerHTML=`
            <h2>Create a new pond or join an existing one</h2>
            <h3>Join</h3>
            <input class="dialogInline inviteCodeInput" type="text" placeholder="Your invite code. Example: abc123" id="inviteCodeInput"/>
            <button class="button dialogInline" id="join">Join</button>
            <hr class="dialogDivider"/>
            <h3>Create</h3>
            <input class="dialogInline pondNameInput" type="text" placeholder="Pond name" id="pondNameInput"/>
            <button class="button dialogInline" id="create">Create</button>
            <hr class="dialogDivider"/>
            <button class="button closeButton">Cancel</button>
            <p class="error" id="errorMessage"></p>
            <p class="success" id="successMessage"></p>
        `;
        document.body.appendChild(pondCreationDialog);
        const createButton=pondCreationDialog.querySelector("#create");
        createButton.addEventListener("click",async()=>{
            createButton.disabled=true;
            const pondName=pondCreationDialog.querySelector("#pondNameInput").value.trim();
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
                // add yourself as a waterlily to the new pond
                await waterLilies.add(pondId,(await login.getCurrentUser()).uid);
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
