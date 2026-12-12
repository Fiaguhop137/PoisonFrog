import * as firebase from "./firebase.js";
import * as dom from "./dom.js";
export async function load(pondId,container,pondDetailsDiv,pond,isLotus,showPond){
    const lilyPads=await firebase.readCollection(`ponds/${pondId}/lilyPads`);
    dom.safeElementAdd(pondDetailsDiv,"p","",`Lily Pads: ${lilyPads?.length||"No"}`);
    if(isLotus){dom.safeElementAdd(pondDetailsDiv,"button","addLilyPad","Add Lily Pad");}
    for(const lilyPad of lilyPads||[]){dom.safeElementAdd(pondDetailsDiv,"button",lilyPad.id,lilyPad.name,"lilyPad");}
    try{
        const addLilyPadButton=document.getElementById("addLilyPad");
        addLilyPadButton.addEventListener("click",async()=>{
            const lilyPadCreationDialog=document.createElement("dialog");
            dom.safeElementAdd(lilyPadCreationDialog,"h2","",`Add a new Lily Pad to ${pond.name}`);
            dom.safeElementAdd(lilyPadCreationDialog,"input","lilyPadName","","");
            dom.safeElementAdd(lilyPadCreationDialog,"button","create","Create");
            dom.safeElementAdd(lilyPadCreationDialog,"button","close","Cancel");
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
            lilyPadCreationDialog.showModal();
        });
    }catch(e){console.log("Not lotus, skipping addLilyPad button setup.");};
};
