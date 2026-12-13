let currentPhrase=""
let currentIndex=0;
let currentStartIndex=0;
let typingTimer=null;
let gameStartTime=0;
let isGameActive=true
let lineTop=0

const keyboard=new Audio("audio/sound/keyboard.mp3");
const backgroundMusic=new Audio("audio/music/background.mp3");
function playSong(){
backgroundMusic.volume=0.03;
backgroundMusic.play();
}
backgroundMusic.addEventListener('ended',()=>{
playSong();
});
function activateAudio(){
if(backgroundMusic.paused){
    playSong();
}
 document.removeEventListener('click', activateAudio);
document.removeEventListener('keydown', activateAudio);
}
document.addEventListener('click', activateAudio)
document.addEventListener('keydown', activateAudio)





function soundKeyboard(){
const cloneKeyboard=keyboard.cloneNode();
cloneKeyboard.volume=0.1;
cloneKeyboard.speed=1.3
cloneKeyboard.play();
}


const typingDisplay=document.getElementById("typing-display")

function spawnNewPhrase(){
    round++;
    updateRoundUI()
    playerHealth.configRound(round)
    playerHealth.resetTimer()

    const isBoss=round>0 && round%5===0;
    playerBoss.checkRound(round, currentPhrase.length)
    currentPhrase= randomWordPhrase(isBoss);
    playerBoss.updateTimeLimit(currentPhrase.length)


    currentIndex=0;
    currentStartIndex=0;
    isGameActive=true;

    renderPhrase();
}

function renderPhrase(){
    typingDisplay.innerHTML="";
    const cursorElement=document.createElement("div")
    cursorElement.id="cursorMove"
    typingDisplay.appendChild(cursorElement)

    const words=currentPhrase.split(" ")
    for(let wordIndex=0; wordIndex<words.length; wordIndex++){
        const wordElement=document.createElement("span")
        wordElement.classList.add("word")

        for(let charIndex=0; charIndex<words[wordIndex].length; charIndex++){
            const charSpan=document.createElement("span")
            charSpan.innerText=words[wordIndex][charIndex];
            charSpan.classList.add("letter", "untyped");
            wordElement.appendChild(charSpan)
        }

        if(wordIndex<words.length-1){
            const spaceSpan=document.createElement("span")
            spaceSpan.innerText=" ";
            spaceSpan.classList.add("letter", "untyped");
            wordElement.appendChild(spaceSpan)
        }

        typingDisplay.appendChild(wordElement)
    }
    typingDisplay.scrollTop=0;
    const firstLetter=typingDisplay.querySelector(".letter")
    lineTop=firstLetter.offsetTop
        moveCursor();
}

function rerollCurrentPhrase(){
    currentPhrase=randomWordPhrase();
    currentIndex=0;
    currentStartIndex=0;
    gameStartTime=0;
    isGameActive=true;
    clearTimeout(typingTimer);
    typingDisplay.classList.remove("typing");
    renderPhrase();
    return currentPhrase.length;
}


window.addEventListener("keydown", (e)=>{
    if(!isGameActive) return;
    if(e.key.length>1 && e.key!=="Backspace") return;
    if (e.key!=="Backspace") {soundKeyboard();}

    if(currentIndex===0 && e.key!=="Backspace") {
        gameStartTime=performance.now()
        if(playerBoss.isBoss){
            playerBoss.start()
            playerBoss.rerollModifier.style.display="none"
        }else{
            playerHealth.start()
        }
    }

    typingDisplay.classList.add("typing")
    clearTimeout(typingTimer)
    typingTimer=setTimeout(()=>{
        typingDisplay.classList.remove("typing");
    }, 1200)

    const letter=typingDisplay.querySelectorAll(".letter")





    if(e.key==="Backspace"){
        if(playerBoss.hasModifier("noBackspacing")) return;
        if(currentIndex>currentStartIndex){
        backspaceCount++
        currentIndex--;
        const activeLetter=letter[currentIndex]
        activeLetter.classList.remove("correct", "incorrect")
       activeLetter.classList.add("untyped")
        delete activeLetter.dataset.wrongChar;
        
        if(currentPhrase[currentIndex]===" "){
            activeLetter.innerText=" ";
        }
        moveCursor();
    }
    return;

}
    if(currentIndex>=currentPhrase.length) return;
    
    const targetLetter=currentPhrase[currentIndex];
    const activeLetter=letter[currentIndex]

if(targetLetter===" "&& e.key!==" "){
    activeLetter.innerText=e.key
    activeLetter.classList.remove("untyped")
    activeLetter.classList.add("incorrect")
    currentIndex++;
    checkCompleteWord();
    currentStartIndex=currentIndex;
    moveCursor()
    return;
}




    if(e.key===targetLetter){
        activeLetter.classList.remove("untyped")
        activeLetter.classList.add("correct")
    }else{
        activeLetter.classList.remove("untyped")
        activeLetter.classList.add("incorrect")
    }
    currentIndex++;
    if(targetLetter===" " || currentIndex===currentPhrase.length){
        checkCompleteWord();
        currentStartIndex=currentIndex;
    }
   
    if(currentIndex>=currentPhrase.length){
        isGameActive=false
        const cursorElement=document.getElementById("cursorMove")
        cursorElement.style.display="none"
        letter.forEach((charSpan)=>{
            charSpan.classList.add("completed")
        })
        const totalErrors=typingDisplay.querySelectorAll(".letter.incorrect").length;
        const result=calcWPM(currentPhrase.length, gameStartTime, totalErrors);
        const roundStats =new endRoundStats(
            totalErrors, result.accuracy, result.netWPM, maxStreak, backspaceCount)
        endRound(roundStats);
        gameStartTime=0;
        return;
    }
    moveCursor();

})







//--------------------------------------------------------



function checkCompleteWord(){
    const letterSpan=typingDisplay.querySelectorAll(".letter")
    if (playerBoss.isBoss&& playerBoss.hasModifier("taxes")&& playerCoins.coins>0){
        playerCoins.removeCoins(2, true)
    }
    let wordError=false;
    for(let x=currentStartIndex; x <currentIndex; x++){
        if(letterSpan[x].classList.contains("incorrect")){
            wordError=true;
            break;
        }
    }

    const wordLength=currentIndex-currentStartIndex;
    if(wordError){
        for(let x=currentStartIndex; x<currentIndex; x++){
            if(currentPhrase[x]!==" "){
            letterSpan[x].classList.add("errorWord")
            }
        }
        onWordCompleteWithErrors(wordLength);
    }else{
        onWordCompleteWithoutErrors(wordLength);
    }
}

function moveCursor(){
    const cursorElement=document.getElementById("cursorMove")
    const letterSpan=typingDisplay.querySelectorAll(".letter")
    if(letterSpan.length===0) return;
    
    const isAtEnd=currentIndex>=letterSpan.length;
    const targetSpan= isAtEnd ? letterSpan[letterSpan.length-1] : letterSpan[currentIndex]

    const leftPosition=targetSpan.offsetLeft + (isAtEnd ? targetSpan.offsetWidth:0)
    cursorElement.style.left=leftPosition+"px"
    cursorElement.style.top=targetSpan.offsetTop+"px";

    const targetLineTop=targetSpan.offsetTop
    if(targetLineTop>lineTop){
        letterSpan.forEach(letter=>{
            if(letter.offsetTop===lineTop){
                letter.classList.add("completed")
            }
        })
    }
    letterSpan.forEach(letter=>{
        if(letter.offsetTop===targetLineTop){
            letter.classList.remove("completed")
        }
    })

    const lineHeight=targetSpan.offsetHeight || 0
    const targetCenter=targetLineTop + (lineHeight/2)
    typingDisplay.scrollTop=Math.max(0,
        targetCenter-(typingDisplay.clientHeight/2)
    )

    lineTop=targetLineTop
    updateVision()
}
    
//vision stuff
function updateVision(){
    const letters=typingDisplay.querySelectorAll(".letter")
    const lowVision= typingDisplay.classList.contains("low-vision")

    letters.forEach((span, i)=>{
        if(!lowVision){
            span.classList.remove("near-vision")
            return
        }
        const near=Math.abs(i-currentIndex)<=4
        //flip
        span.classList.toggle("near-vision", near)
    })
}
window.addEventListener("resize",()=>{
    moveCursor();
})

spawnNewPhrase();