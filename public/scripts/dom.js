export function safeElementAdd(parent,element,id,text,classes=""){
    // Dont you just hate it when javascript doesnt let you name a varible class for no reason 
    const el=document.createElement(element);
    el.id=id;
    if(classes){el.classList.add(classes);};
    el.textContent=text;
    parent.appendChild(el);
    return el;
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
