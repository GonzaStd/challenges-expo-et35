function findCookie(name){
    let cookie = document.cookie.split('; ')
        .find(row => row.startsWith(name + "="))
    if (cookie)
        return cookie.substring(name.length + 1);
    else
        return null;

}

document.addEventListener("DOMContentLoaded", ()=>{
    let tokenCookie = findCookie("token");
    if (tokenCookie){
        fetch("https://localhost:3000/auth/verify", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({token: tokenCookie})
        })
            .then(response => response.json().then(data => ({
                status: response.status,
                data: data
            })))
            .then(result => {
                if (result.status === 202) open();
                else {
                    console.log(result.status);
                    close()
                }
            });
    }
    let formEnroll = document.querySelector("form#auth");
    formEnroll.addEventListener("submit", (e) => authentication(e));
    let closeSession = document.querySelector("button.session");
    closeSession.addEventListener("click", (e) => close(e));
})

let authArr = document.querySelectorAll(".authentication");
let sessionArr = document.querySelectorAll(".session");
let challengeArr = document.querySelectorAll(".challenge");

let authMessage = document.querySelector("p.status");
let nameSession = document.querySelector("#nameSession");

async function authentication(e){
    e.preventDefault();
    let nameInput = document.querySelector("#nameInput");
    let password = document.querySelector("#password");
    let password_secured = await hashPass(password.value);

    fetch("https://localhost:3000/auth", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            name: nameInput.value,
            password_secured: password_secured
        })
    }).then(response => response.json())
        .then(data => {
            if(data.error){
                authMessage.classList.add("wrong");
                authMessage.textContent = data.error;
            }
            else {
                document.cookie = "token=" + data.token + ";" + "expires=" + (24 * 60 * 60 ) + ";path=/";
                document.cookie = "name=" + data.name + ";" + "expires=" + (24 * 60 * 60 ) + ";path=/";
                //location.reload();
            }

    })

}

function open(){
    nameSession.textContent = findCookie("name");
    authArr.forEach(a => a.style.visibility = "collapse");
    sessionArr.forEach( s => s.style.visibility = "visible");
    challengeArr.forEach( c => c.style.visibility = "visible");
}

function close(){
    document.cookie = "token=; path=/; SameSite=Lax; Secure; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    document.cookie = "name=; path=/; SameSite=Lax; Secure; expires=Thu, 01 Jan 1970 00:00:00 GMT";

    authArr.forEach(a => a.style.visibility = "visible");
    sessionArr.forEach( s => s.style.visibility = "collapse");
    challengeArr.forEach( c => c.style.visibility = "collapse");
}

async function hashPass(plain) {
    let encoder = new TextEncoder();
    let data = encoder.encode(plain);
    let hashBuffer = await crypto.subtle.digest('SHA-256', data);
    let hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
