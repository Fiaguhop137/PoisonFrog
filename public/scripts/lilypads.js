import * as firebase from "./firebase.js";
import * as dom from "./dom.js";
import * as ribbits from "./ribbits.js";
export async function load(pondId,container,pondDetailsDiv,pond,isLotus,showPond){
    const lilyPads=await firebase.readCollection(`ponds/${pondId}/lilyPads`);
    dom.safeElementAdd(pondDetailsDiv,"p","",`${lilyPads?.length||"No"} Lilypad${lilyPads?.length===1?"":"s"}`,"pondStat");
    if(isLotus){dom.safeElementAdd(pondDetailsDiv,"button","addLilyPad","Add Lilypad","button");}
    for(const lilyPad of lilyPads||[]){
        const lilyPadButton=dom.safeElementAdd(pondDetailsDiv,"button",`lilyPad-${lilyPad.id}`,lilyPad.name,"lilyPad");
        lilyPadButton.addEventListener("click",async()=>{
            await ribbits.load(pondId,lilyPad.id);
        });
    };
    try{
        const addLilyPadButton=document.getElementById("addLilyPad");
        addLilyPadButton.addEventListener("click",async()=>{
            const lilyPadCreationDialog=document.createElement("dialog");
            lilyPadCreationDialog.classList.add("dialog");
            dom.safeElementAdd(lilyPadCreationDialog,"h2","",`Add a new Lilypad to ${pond.name}`);
            dom.safeElementAdd(lilyPadCreationDialog,"input","lilyPadName","","");
            dom.safeElementAdd(lilyPadCreationDialog,"button","create","Create");
            dom.safeElementAdd(lilyPadCreationDialog,"button","","Cancel","closeButton");
            dom.safeElementAdd(lilyPadCreationDialog,"p","errorMessage","","error");
            dom.safeElementAdd(lilyPadCreationDialog,"p","successMessage","","success");
            dom.addCloseEventListener(lilyPadCreationDialog);
            document.body.appendChild(lilyPadCreationDialog);
            const createButton=lilyPadCreationDialog.querySelector("#create");
            createButton.addEventListener("click",async()=>{
                createButton.disabled=true;
                const lilyPadName=lilyPadCreationDialog.querySelector("#lilyPadName").value.trim();
                if(!lilyPadName){
                    const errorMessage=lilyPadCreationDialog.querySelector("#errorMessage");
                    errorMessage.textContent="Lilypad name cannot be empty.";
                    createButton.disabled=false;
                    return;
                };
                if(lilyPadName.length>64){
                    const errorMessage=lilyPadCreationDialog.querySelector("#errorMessage");
                    errorMessage.textContent="Lilypad name cannot exceed 64 characters.";
                    createButton.disabled=false;
                    return;
                };
                try{
                    await firebase.write(`ponds/${pondId}/lilyPads`,{
                        name:lilyPadName,
                        createdAt:firebase.getTimestamp()
                    });
                    console.log("Lilypad created successfully:",lilyPadName);
                    const errorMessage=lilyPadCreationDialog.querySelector("#errorMessage");
                    errorMessage.textContent="";
                    const successMessage=lilyPadCreationDialog.querySelector("#successMessage");
                    successMessage.textContent=`Lilypad created successfully!`;
                    lilyPadCreationDialog.close();
                    lilyPadCreationDialog.remove();
                    await showPond(pondId,container);
                }catch(error){
                    console.error("Error creating Lilypad:",error);
                    createButton.disabled=false;
                };
            });
            lilyPadCreationDialog.showModal();
        });
    }catch(e){console.log("Not lotus, skipping addLilyPad button setup.");};
};
