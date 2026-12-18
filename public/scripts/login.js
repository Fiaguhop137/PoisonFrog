import * as firebase from "./firebase.js";
export async function load(){
    const body=document.getElementById("body");
    body.innerHTML=`
        <h1 class="pageTitle">PoisonFrog</h1>
        <p class="pageIntro">Welcome to PoisonFrog!</p>
        <div id="loginBox">
            <h2>Login</h2>
            <input class="authInput" type="text" placeholder="Username" id="loginUsername"/>
            <div class="passwordWrapper">
                <input class="authInput passwordInput" type="password" placeholder="Password" id="loginPassword"/>
                <input class="passwordToggle" type="checkbox" id="showLoginPassword" aria-label="Show Password">
            </div>
            <button class="button" id="loginButton">Login</button>
        </div>
        <div id="registerBox">
            <h2>Register</h2>
            <input class="authInput" type="text" placeholder="Username" id="registerUsername"/>
            <div class="passwordWrapper">
                <input class="authInput passwordInput" type="password" placeholder="Password" id="registerPassword"/>
                <input class="passwordToggle" type="checkbox" id="showRegisterPassword" aria-label="Show Password">
            </div>
            <button class="button" id="registerButton">Register</button>
        </div>
    `;
    const loginButton=document.getElementById("loginButton");
    const registerButton=document.getElementById("registerButton");
    const showLoginPasswordButton=document.getElementById("showLoginPassword");
    const showRegisterPasswordButton=document.getElementById("showRegisterPassword");
    showLoginPasswordButton.addEventListener("click",()=>{
        const loginPasswordInput=document.getElementById("loginPassword");
        if(loginPasswordInput.type==="password"){loginPasswordInput.type="text";}
        else{loginPasswordInput.type="password";}
    });
    showRegisterPasswordButton.addEventListener("click",()=>{
        const registerPasswordInput=document.getElementById("registerPassword");
        if(registerPasswordInput.type==="password"){registerPasswordInput.type="text";}
        else{registerPasswordInput.type="password";}
    });
    const loginUsername=document.getElementById("loginUsername").value;
    const loginPassword=document.getElementById("loginPassword").value;
    const registerUsername=document.getElementById("registerUsername").value;
    const registerPassword=document.getElementById("registerPassword").value;
    //add enter key event listener for all the input fields to trigger login or register
    const loginInputs=[loginUsername,loginPassword];
    const registerInputs=[registerUsername,registerPassword];
    //manually just triggering click is probably not the best way to do this, but its easy and it works so idc
    loginInputs.forEach(input=>{input.addEventListener("keypress",event=>{if(event.key==="Enter"){loginButton.click();}});});
    registerInputs.forEach(input=>{input.addEventListener("keypress",event=>{if(event.key==="Enter"){registerButton.click();}});});
    loginButton.addEventListener("click",async()=>{
        try{
            await firebase.login(loginUsername,loginPassword);
        }catch(error){
            console.error("Error logging in:",error);
            alert("Error logging in: "+error.message);
        };
    });
    registerButton.addEventListener("click",async()=>{
        try{
            const newUserData=await firebase.register(registerUsername,registerPassword);
            console.log("New frog created:",newUserData);
            await firebase.create('frogs',newUserData.uid,{
                username:newUserData.displayName,
                createdAt:firebase.getTimestamp()
            });
            return newUserData;
        }catch(error){
            if(error.code=="auth/email-already-in-use"){alert("Username already in use. Perhaps you meant to login?");}
            else{alert("Error registering: "+error.message);}
        }
    });
};
export async function logout(){return await firebase.logout();};
export const getCurrentUser=()=>firebase.getCurrentUser();
