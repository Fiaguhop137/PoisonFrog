import * as firebase from "./firebase.js";
import * as dom from "./dom.js";
export async function add(pondId,uid){
    return firebase.write(`ponds/${pondId}/waterLilies`,{
        waterLily:uid,
        joinedAt:firebase.getTimestamp()
    });
}
export async function load(pondId,pondDetailsDiv,pond,isLotus){
    const waterLilies=await firebase.readCollection(`ponds/${pondId}/waterLilies`);
    const viewWaterLiliesButton=dom.safeElementAdd(pondDetailsDiv,"button","",`${waterLilies.length} Waterlil${waterLilies.length===1?"y":"ies"}`,"viewWaterLilies");
    if(isLotus){dom.safeElementAdd(pondDetailsDiv,"button","addWaterLily","Add Waterlily");}
    // show a dialog with the list of waterlilies when the button is clicked
    viewWaterLiliesButton.addEventListener("click",async()=>{
        const waterLiliesDialog=document.createElement("dialog");
        waterLiliesDialog.classList.add("dialog");
        dom.safeElementAdd(waterLiliesDialog,"h2","",`Waterlilies in ${pond.name}`);
        const waterLiliesList=dom.safeElementAdd(waterLiliesDialog,"div","waterLiliesList","");
        dom.safeElementAdd(waterLiliesDialog,"button","","Close","closeButton");
        const waterLilyElements=await Promise.all(waterLilies.map(async(waterLily)=>{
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
            return waterLilyElement;
        }));
        waterLilyElements.forEach(waterLilyElement=>waterLiliesList.appendChild(waterLilyElement));
        document.body.appendChild(waterLiliesDialog);
        dom.addCloseEventListener(waterLiliesDialog);
        waterLiliesDialog.showModal();
    });
    // only show the add waterlily button if the user is the lotus of the pond
    if(isLotus){
        const addWaterLilyButton=document.getElementById("addWaterLily");
        addWaterLilyButton.addEventListener("click",async()=>{await addWaterLilyDialog(pondId,pondDetailsDiv,pond);});
    }
}
async function addWaterLilyDialog(pondId,pondDetailsDiv,pond){
    const addWaterLilyDialog=document.createElement("dialog");
    addWaterLilyDialog.classList.add("dialog");
    dom.safeElementAdd(addWaterLilyDialog,"h2","",`Add a new Waterlily to ${pond.name}`);
    dom.safeElementAdd(addWaterLilyDialog,"p","",`Enter the username of the frog you want to add as a Waterlily or have them enter a invite code.`);
    dom.safeElementAdd(addWaterLilyDialog,"button","generateInviteCode","Generate Invite Code");
    dom.safeElementAdd(addWaterLilyDialog,"input","waterLilyUsername","","Username");
    dom.safeElementAdd(addWaterLilyDialog,"button","add","Add");
    dom.safeElementAdd(addWaterLilyDialog,"button","","Cancel","closeButton");
    dom.safeElementAdd(addWaterLilyDialog,"p","errorMessage","","error");
    dom.safeElementAdd(addWaterLilyDialog,"p","successMessage","","success");
    dom.addCloseEventListener(addWaterLilyDialog);
    document.body.appendChild(addWaterLilyDialog);
    const addButton=addWaterLilyDialog.querySelector("#add");
    addButton.addEventListener("click",async()=>{
        addButton.disabled=true;
        const waterLilyUsername=addWaterLilyDialog.querySelector("#waterLilyUsername").value.trim();
        if(!waterLilyUsername){
            const errorMessage=addWaterLilyDialog.querySelector("#errorMessage");
            errorMessage.textContent="Username cannot be empty.";
            addButton.disabled=false;
            return;
        }
        try{
            const waterLilyUser=await firebase.getUserByUsername(waterLilyUsername);
            if(!waterLilyUser){
                const errorMessage=addWaterLilyDialog.querySelector("#errorMessage");
                errorMessage.textContent="User not found.";
                addButton.disabled=false;
                return;
            }
            await add(pondId,waterLilyUser.uid);
            console.log("Waterlily added successfully:",waterLilyUsername);
            const errorMessage=addWaterLilyDialog.querySelector("#errorMessage");
            errorMessage.textContent="";
            const successMessage=addWaterLilyDialog.querySelector("#successMessage");
            successMessage.textContent=`Waterlily added successfully!`;
            addWaterLilyDialog.close();
            addWaterLilyDialog.remove();
            await load(pondId,pondDetailsDiv,pond,true);
        }catch(error){
            console.error("Error adding Waterlily:",error);
            const errorMessage=addWaterLilyDialog.querySelector("#errorMessage");
            errorMessage.textContent="Error adding Waterlily: "+error.message;
            addButton.disabled=false;
        }
    });
    const generateInviteCodeButton=addWaterLilyDialog.querySelector("#generateInviteCode");
    generateInviteCodeButton.addEventListener("click",async()=>{
        generateInviteCodeButton.disabled=true;
        try{
            const inviteCode=firebase.generateInviteCode();
            const successMessage=addWaterLilyDialog.querySelector("#successMessage");
            successMessage.textContent=`Invite code generated successfully: ${inviteCode}`;
            console.log("Invite code generated successfully:",inviteCode);
        }catch(error){
            console.error("Error generating invite code:",error);
            const errorMessage=addWaterLilyDialog.querySelector("#errorMessage");
            errorMessage.textContent="Error generating invite code: "+error.message;
        }
        finally{generateInviteCodeButton.disabled=false;};
    });
    addWaterLilyDialog.showModal();
};
