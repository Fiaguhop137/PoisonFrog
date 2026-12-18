// This code looks weird because i literally copied it from the firebase website. 
// I don't know what it does, but it works. Don't touch it
const firebaseConfig = {
  apiKey: "AIzaSyCMqC_mgnE0wOIqUkJGEnndXVihacm21Ss",
  authDomain: "poisonfrog-1f89a.firebaseapp.com",
  projectId: "poisonfrog-1f89a",
  storageBucket: "poisonfrog-1f89a.firebasestorage.app",
  messagingSenderId: "245881766424",
  appId: "1:245881766424:web:da21c28d7d7badfbe7396d",
  measurementId: "G-6D5YC79V1S"
};
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
// Okay everything after this is my code. I don't know what the above does, but it works. Don't touch it
// Looking back, why did I capitalize my comments AND use proper grammer? Shame on you, past me. You are a disgrace to bad spellers everywhere. 
import {getFirestore,doc,collection,getDoc,getDocs,addDoc,setDoc,updateDoc,serverTimestamp,query,orderBy,limit,startAfter,documentId,where,onSnapshot} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {getAuth,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,onAuthStateChanged,updateProfile} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
let database;
let auth;
let cachedAuthorNames={};
export async function getMyPonds(uid){
    const ponds=collection(database,"ponds");
    const results=new Map();
    try{
        const owned=await getDocs(query(ponds,where("lotus","==",uid)));
        owned.forEach(doc=>results.set(doc.id,doc));
    }
    catch(error){console.error("Error fetching owned ponds:",error);}
    try{
        const joined=await getDocs(query(ponds,where("waterLilies","array-contains",uid)));
        joined.forEach(doc=>results.set(doc.id,doc));
    }
    catch(error){console.error("Error fetching joined ponds:",error);}
    return [...results.values()];
}
export function load(){
    console.log("Firebase loading...");
    if(database&&auth){console.log("Firebase already loaded");return [database,auth];};
    const app=initializeApp(firebaseConfig);
    database=getFirestore(app);
    auth=getAuth(app);
    console.log("Firebase loaded");
    return [database,auth];
};
export async function onNew(path,callback){
    const constraints=[orderBy("timestamp","desc"),orderBy(documentId()),limit(1)];
    const q=query(collection(database,path),...constraints);
    return onSnapshot(q,snapshot=>{
        snapshot.docChanges().forEach(change=>{
            if(change.type==="added"){callback({...change.doc.data(),id:change.doc.id});};
        });
    });
};
export function usernameEmail(username){
    const name=username.trim().toLowerCase();
    if(!/^[a-z0-9_]{1,45}$/.test(name)){throw new Error("Username must be under 45 characters and contain only letters, numbers, and underscores.");}
    return `${name}@poisonfrog.invalid`;
};
export async function register(username,password){
    const credential=await createUserWithEmailAndPassword(auth,usernameEmail(username),password);
    await updateProfile(credential.user,{displayName:username.trim()});
    return credential.user;
};
export async function login(username,password){
    const credential=await signInWithEmailAndPassword(auth,usernameEmail(username),password);
    return credential.user;
};
export async function read(path){
    const snapshot=await getDoc(doc(database,path));
    return snapshot.exists()?{...snapshot.data(),id:snapshot.id}:null;
};
export async function readCollection(path){
    const snapshot=await getDocs(collection(database,path));
    return snapshot.docs.map(item=>({...item.data(),id:item.id}));
};
export function generateInviteCode(length=6){
  const chars="0123456789abcdefghijkmnpqrstuwxy";
  const bytes=crypto.getRandomValues(new Uint8Array(length));
  let result="";
  for(let i=0;i<length;i++){result+=chars[bytes[i]&31];};
  return result;
};
export function normalizeInviteCode(code){
    const fixes={"o":"0","l":"1","z":"2","v":"u"};
    code=code.toLowerCase();
    //i hate regex
    code=code.replaceAll(/[olzv]/g,(c)=>fixes[c]);
    code=code.replaceAll(/[^0123456789abcdefghijkmnpqrstuwxy]/g,"");
    return code;
}
export async function getReadable(path,pageSize=20,cursor=null){
    const constraints=[orderBy("timestamp","desc"),orderBy(documentId()),limit(pageSize)];
    if(cursor){constraints.push(startAfter(cursor));};
    const snapshot=await getDocs(query(collection(database,path),...constraints));
    return{
        items:snapshot.docs.map(item=>({...item.data(),id:item.id})),
        nextCursor:snapshot.docs.length===pageSize?snapshot.docs.at(-1):null
    };
};
export async function getCurrentUser(){
    if(!auth){load();};
    await auth.authStateReady();
    return auth.currentUser;
};
export async function getUserById(uid){
    let authorName=uid;
    if(cachedAuthorNames[authorName]){return cachedAuthorNames[authorName];}
    else{
        // i lowkey forgot why i added this it shaves off like literally 3 attoseconds
        // i think its to save api requests or smth
        try{
            const userData=await read(`frogs/${uid}`);
            if(userData?.username){authorName=userData.username;};
        }
        catch(error){console.error("Error fetching user data:",error);}
    }
    //dont save if it just returned the uid. in the off chance the user named themselves after their uid then the user is an idiot
    if(uid!==authorName){cachedAuthorNames[uid]=authorName;};
    return authorName;
};
export function generateId(){return doc(collection(database,"temp")).id;};
export async function write(path,data){return (await addDoc(collection(database,path),data)).id;};
export function onLogin(callback){return onAuthStateChanged(auth,callback);};
export async function logout(){await signOut(auth);};
export function getTimestamp(){return serverTimestamp();};
export async function create(path,id,data){return await setDoc(doc(database,path,id),data,{merge:true});};
export async function update(path,data){await updateDoc(doc(database,path),data);};
