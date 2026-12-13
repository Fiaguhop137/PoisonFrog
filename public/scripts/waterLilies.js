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
    const viewWaterLiliesButton=dom.safeElementAdd(pondDetailsDiv,"button","viewWaterLilies",`${waterLilies.length} Waterlil${waterLilies.length===1?"y":"ies"}`);
    if(isLotus){dom.safeElementAdd(pondDetailsDiv,"button","addWaterLily","Add Waterlily");}
    // show a dialog with the list of waterlilies when the button is clicked
    viewWaterLiliesButton.addEventListener("click",async()=>{
        const waterLiliesDialog=document.createElement("dialog");
        dom.safeElementAdd(waterLiliesDialog,"h2","",`Waterlilies in ${pond.name}`);
        const waterLiliesList=dom.safeElementAdd(waterLiliesDialog,"div","waterLiliesList","");
        dom.safeElementAdd(waterLiliesDialog,"button","close","Close");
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
        addWaterLilyButton.addEventListener("click",()=>alert("coming soon"));
    }
}
