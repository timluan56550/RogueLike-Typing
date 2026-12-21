let round=9;
let currentTarget=null;
let streak=0
let maxStreak=0
let backspaceCount=0;
const bossModifier=[
    {
        id:"fasterClock",
        title:"FASTER CLOCK",
        info:"1.2x less time",
        stackable: true,
        coins: 2,
        timeScale: 0.8,
        effect:()=>{ }
    },
    {
        id:"morePunctuation",
        info:"Adds punctuation. More stacks the harder",

        title:"MORE PUNCTUATION",
        stackable: true,
        coins: 2,

        injectSymbols: true,
        effect:()=>{}
    },
    {
        id:"noBackspacing",
        info:"No backspace allowed",

        stackable: false,
        coins: 3,

        title:"NO BACKSPACING",
        effect:()=>{}
    },
    {
        id:"2XDamage",
        stackable: true,
        info:"Take 2x more damage",

        coins: 2,
        damageScale: 2,
        title:"2X DAMAGE",
        effect:()=>{}
    },
    {
        id:"blinking",
        stackable: false,
        info:"The typing area fades in and out",

        coins: 4,
        title:"BLINKING",
        effect:()=>{}
    },  
     {
        id:"lowVision",
        coins: 3,
        info:"Vision is limited to the nearest characters",

        stackable: false,
        title:"LOW VISION",
        effect:()=>{document.getElementById("typing-display").classList.add("low-vision")}
    },  
    {
        id:"blur",
        coins: 3,
        info:"Turns all words blurred",

        stackable: false,
        title:"BLURRED",
        effect:()=>{
            document.getElementById("typing-display").classList.add("blurred")
        }
    },  
    {
        id:"scrambled",
        coins: 4,
        info:"Turns all words scrambled. 1.05x more time",

        stackable: false,
        timeScale: 1.05,
        title:"SCRAMBLED",
        effect:()=>{}
    },  
    {
        id:"allCaps",
        coins: 2,
        info:"Turns all letters uppercase",

        stackable: false,
        title:"ALL CAPS",
        effect:()=>{}
    },  
    {
        id:"reversed",
        info:"Turns all words reversed. 1.05x more time",
        timeScale: 1.05,
        coins: 3,
        stackable: false,
        title:"REVERSED",
        effect:()=>{}
    },  
    {
        id:"taxes",
        coins: 10,
        info:"Each words takes away 2 coins",

        stackable: false,
        title:"TAXES",
        effect:()=>{}
    },  
    {
        id:"doubleLetters",
        coins: 4,
        info:"Every letter is duplicated.",

        stackable: false,
        title:"DOUBLE LETTERS",
        effect:()=>{}
    },  
]
function wait(time){
    return new Promise(
        done=>setTimeout(done, time)
    )
}
function createCoin(width="1rem", height=width, style={}){
    const coin=document.createElement("span")
    coin.classList.add("coin")
    coin.style.width=width
    coin.style.height=height
    Object.assign(coin.style, style)

    return coin
}
class bossStuff{
    constructor(){
        this.isBoss=false;
        this.activeModifiers=[];

        this.timeLimit=60000
        this.timeLeft=60000
        this.isRunning=false;
        this.lastFrame=null;

        this.gameBox=document.getElementById("game-box")
        this.typingDisplay=document.getElementById("typing-display")
        this.roundStuff=document.getElementById("round-stuff")
        this.roundLabel=document.getElementById("round-label")
        this.typeDisplay=document.getElementById("round-type")
        this.timerCircle=document.getElementById("damage-timer")
        this.timerProgress=document.getElementById("damage-progress")
        this.timerCount=document.getElementById("damage-count")
        this.loop=this.loop.bind(this)
        this.modifierClasses=["blinking", "blurred","low-vision"]
        this.info=document.getElementById("info-display")
        this.rerollModifier=document.getElementById("reroll-modifier")

        this.rerollCost=10
        this.currentBossTier=1
        this.rerollModifier.addEventListener("click", ()=>{
            if(!this.isBoss||playerCoins.coins<this.rerollCost)return
            playerCoins.removeCoins(this.rerollCost)
            this.rerollCost*=2
            this.clearModifiers()
            this.activeModifiers=this.randomModifiers(this.currentBossTier+2)
            this.applyModifierEffects()
            this.applyDamageModifiers(round)
            this.updateModifierPills()
            this.currentCharCount=rerollCurrentPhrase()
            this.updateTimeLimit(this.currentCharCount,round)

            this.updateRerollModifier()
        })
        this.updateRerollModifier()
        this.currentCharCount=100
    }
    randomModifiers(count){
        const picked=[]
        let temp = [...bossModifier]
        for (let x=0; x<count; x++){
            const random=Math.floor(Math.random()*temp.length)
            const chosen =temp[random]
            picked.push(chosen)
            if(!chosen.stackable){
                temp.splice(random, 1)
            }
        }
        return picked
    }
    updateTypeDisplay(current=round){
      if(current<=0||current%5===0){
        this.typeDisplay.innerHTML=""
        return;
      }
      if(current%2===0){
        this.typeDisplay.innerHTML='<span id="shop-next">SHOP NEXT</span>'
      }else{
        this.typeDisplay.innerHTML=""
      }
    }
    hasModifier(id){
        return this.activeModifiers.some(modifier=>modifier.id===id)
    }
    clearModifiers(){
        this.typingDisplay.classList.remove(...this.modifierClasses)
        updateVision()
    }
    applyModifierEffects(){
        this.activeModifiers.forEach(modifier=>modifier.effect())
    }
applyDamageModifiers(currentRound=round){
    const scale=Math.floor(Math.max(1,currentRound)-1)
    const baseDamage=playerHealth.baseMistypeDamage+scale
    let combinedDamage=1
    this.activeModifiers.forEach(modifier=>{
        if(modifier.damageScale){
            combinedDamage*=modifier.damageScale
        }
    })
    playerHealth.mistypeDamage=Math.round(baseDamage*combinedDamage)
}
clearBossMode(){
    this.isBoss=false;
    this.activeModifiers=[];
    this.gameBox.classList.remove("boss-mode")
    this.roundStuff.classList.remove("boss-active")
    this.roundLabel.innerText="ROUND"
    this.typeDisplay.innerText=""
    this.info.style.display="none"
    this.info.innerHTML=""
    this.timerCircle.classList.remove("boss-timer", "urgent")
    this.timerCount.innerText=""
    this.rerollModifier.style.display="none"
    this.clearModifiers()
}
checkRound(currentRound, charCount=60){
    this.stop();
    this.isBoss=currentRound>0&&currentRound%5===0
    //remove
    if(!this.isBoss){
        this.clearBossMode()
        this.updateTypeDisplay(currentRound)
        return false
    }
    //every 5 rounds
    const bossTier=Math.floor(currentRound/5)
    this.currentBossTier=bossTier
    this.currentCharCount=charCount
    this.activeModifiers=this.randomModifiers(bossTier+2)
    this.applyModifierEffects()
    this.applyDamageModifiers(currentRound)

    this.updateModifierPills()
    //makes stuff red for boss mode
    this.gameBox.classList.add("boss-mode")
    this.roundStuff.classList.add("boss-active")
    this.roundLabel.innerText="BOSS ROUND"

    this.timerCircle.classList.add("boss-timer")
    this.timerCircle.classList.remove("urgent")
    this.rerollModifier.style.display="inline-flex"
    this.updateTimerUI()
        this.updateRerollModifier()

    return true 
    }

    updateModifierPills(){
        
        this.typeDisplay.innerHTML=""
        const counts={}
    this.activeModifiers.forEach(modifier=>{
        counts[modifier.title]=(counts[modifier.title]||0)+1
    })

    //this turns into array pairs, the for each pair for its title and count, check it, and join if thers more than 0
    Object.entries(counts).forEach(([title, quantity])=>{
        const pill= document.createElement("span")
        pill.className="modifier-pill"
        pill.textContent=quantity>1? title+" x"+quantity:title;
        const modifier=bossModifier.find(modifier=>modifier.title===title)
        pill.addEventListener("mouseenter",()=>{
            soundSelect()
            console.log("SELECT")
            this.info.style.display="block"
            this.info.innerHTML="<span>"+modifier.info+"</span>"
        })
        pill.addEventListener("mouseleave",()=>{
            this.info.style.display="none"
            this.info.innerHTML=""
        })
        this.typeDisplay.appendChild(pill)
    }) 
    }
    updateRerollModifier(){
        if(!this.rerollModifier)return;
        const able=playerCoins.coins>=this.rerollCost
        this.rerollModifier.classList.toggle("disabled", !able)
        this.rerollModifier.replaceChildren("REROLL "+this.rerollCost, createCoin("1rem"))
    }
    updateTimerUI(){
        const secondsLeft=Math.max(0, Math.ceil(this.timeLeft/1000))
        this.timerCount.innerText=secondsLeft+"s"

        const ratio=Math.max(0, this.timeLeft/this.timeLimit)
         this.timerProgress.style.strokeDashoffset=100-(ratio*100)

            this.timerCircle.classList.toggle("urgent", secondsLeft<=10);
         }
    start(){
        if(this.isRunning||!this.isBoss)return;
        this.lastFrame=null;
        this.isRunning=true;
        if(this.hasModifier("blinking")){
            this.typingDisplay.classList.add("blinking")
        }

    requestAnimationFrame(this.loop)

    }
    stop(){
        this.isRunning=false
        this.lastFrame=null;
    this.clearModifiers()
    }
    loop(time){
        if(!this.isRunning)return;
        if(!this.lastFrame){
            this.lastFrame=time
        }
        const difference = time-this.lastFrame;
        this.lastFrame=time;
        this.timeLeft-=difference
        this.updateTimerUI()
        if(this.timeLeft<=0){
            this.stop()
            playerHealth.takeDamage(playerHealth.hp, true)
            return
        }
requestAnimationFrame(this.loop)
    }
    updateTimeLimit(charCount, bossround=round){
        if(!this.isBoss)return;
        const boss=Math.max(1, Math.floor(bossround/5))
        const tier=Math.pow(0.85, boss-1)
        let combinedTime=tier
        this.activeModifiers.forEach(modifier=>{
        if(modifier.timeScale){
            combinedTime*=modifier.timeScale
        }
    })
         const baseTime=Math.max(15000, charCount*250);
    this.timeLimit=Math.round(baseTime*combinedTime);
    this.timeLeft=this.timeLimit
    this.updateTimerUI()
    
}
    
}
class coinStuff{
constructor(){
    this.coins=10000;
    this.queue=[]
    this.isProcess=false;
    this.fastMode=false
    this.countDisplay=document.getElementById("coin-count")
    this.popupStack=document.getElementById("coin-popup-stack")
    this.updateUI()
}
    setFastMode(enabled){
        this.fastMode=enabled
    }
    updateUI(){
        this.countDisplay.innerText=this.coins;
        window.playerBoss?.updateRerollModifier()
        window.playerShop?.updateReroll()

    }
    calcWordCoins(streak){
        if (streak<5) return 0;
        if (streak<15) return 1;
        if (streak<25){
            return (streak-15)%3===2 ?2:1
        }
        if(streak<50){
            return (streak-25)%3===0?1:2
        }
        return 2
    }
    removeCoins(amount, show=true){
        if(amount<=0|| this.coins<=0) return 0;
        const lost =Math.min(this.coins, amount)
        this.coins-=lost
        this.updateUI();
        if (show && lost>0){
            const popup=document.createElement("div")
            popup.className="coin-stack-popup taxes"
            const number=document.createElement("span")
            number.className="stack-number"
            number.style.color="#fd3a3a"
            number.textContent="-"+lost

            popup.append(number, createCoin("1rem","1rem",{background:"#fd3a3a"}))
            this.popupStack.appendChild(popup)
            setTimeout(()=>{
                popup.classList.add("removing");
                setTimeout(()=> popup.remove(),400)
            },500)
        }
        return lost;
    }
    queueCoins(amount){
        if(amount<=0) return;
        const popup=document.createElement("div")
        popup.className="coin-stack-popup"
        const number=document.createElement("span")
        number.className="stack-number"
        number.textContent="+"+amount
        popup.append(number, createCoin("1rem"))
    this.popupStack.appendChild(popup)
    this.queue.push({
        remaining: amount, popup
    })
    this.processQueue();
    }
    async processQueue(){
        if(this.isProcess) return;
        this.isProcess=true;


        while(this.queue.length>0){
            const current=this.queue[0]
            const number=current.popup.querySelector(".stack-number")
            let tickCount=0;

            while(current.remaining>0){
                const delay= this.fastMode ? 15:
                Math.max(45,Math.round(600*Math.pow(0.70, tickCount)));

                await wait(delay)
                tickCount++
                current.remaining--
                this.coins++;
                this.updateUI()
                number.innerText="+"+current.remaining;
                this.countDisplay.classList.remove("coin-tick")
                void this.countDisplay.offsetHeight
                this.countDisplay.classList.add("coin-tick")
            }

        current.popup.classList.add("removing");
        await wait(this.fastMode? 50:400)
        //remove and move onto the next
        current.popup.remove()
        this.queue.shift()
        }
        this.fastMode=false
    this.isProcess=false

    }
}
class healthStuff{
    constructor(maxHP=100, tick=5000){
        this.hp=maxHP
        this.maxHP=maxHP
        this.tick=tick

        this.isRunning=false;
        this.lastFrame=null;
        this.elapsedTicks=0;
this.popupTimeout=null;

        this.baseTickDamage=1;
        this.baseMistypeDamage=2;
        this.tickDamage=1
        this.mistypeDamage=2;

        this.hpDisplay=document.getElementById("health-stuff")
        this.hpFillDisplay=document.getElementById("hp-fill")
        this.hpCountDisplay=document.getElementById("hp-count")
        this.damageProgressDisplay=document.getElementById("damage-progress")
        this.damageCountDisplay=document.getElementById("damage-count")
    
        this.loop=this.loop.bind(this);
        this.updateUI()
    }
    updateUI(){
        const percent=(this.hp/this.maxHP)*100;
        this.hpFillDisplay.style.width=percent+"%"
        this.hpCountDisplay.innerText=this.hp+" / "+this.maxHP
    }
    takeDamage(amount, silent=false){
        this.hp=Math.max(0,this.hp-amount)
        this.updateUI()

        if(!silent){
        this.damageCountDisplay.innerText="-"+amount;
        this.damageCountDisplay.classList.remove("damage-popup");
        this.hpDisplay.classList.remove("hp-hit")
        void this.hpDisplay.offsetHeight;
        void this.damageCountDisplay.offsetHeight;
        this.damageCountDisplay.classList.add('damage-popup')
        this.hpDisplay.classList.add("hp-hit");

        clearTimeout(this.popupTimeout)
        this.popupTimeout=setTimeout(() => {
           this.damageCountDisplay.innerText=""
           this.damageCountDisplay.classList.remove("damage-popup") 
        }, 900);
    }
}

    
    heal(amount){
        this.hp=Math.min(this.maxHP,this.hp+amount);
        this.updateUI()
    }
    configRound(round){
        const scale=Math.floor((Math.max(1, round)-1))

        // this.tickDamage= this.baseTickDamage+scale;
        this.tick=5000*Math.pow(0.7, scale)
        this.mistypeDamage= this.baseMistypeDamage+scale
    }

    loop(time){
        if(!this.isRunning)return;
        if(!this.lastFrame){
            this.lastFrame=time
        }
        const difference = time-this.lastFrame;
        this.lastFrame=time;
        this.elapsedTicks+=difference

        if(this.elapsedTicks>=this.tick){
            this.elapsedTicks%=this.tick;
            this.takeDamage(this.tickDamage)
        }
        const progress=this.elapsedTicks/this.tick;
        this.damageProgressDisplay.style.strokeDashoffset=100-(progress*100)
requestAnimationFrame(this.loop)
    }


    start(){
        if(this.isRunning)return;
        this.lastFrame=null;
        this.isRunning=true;
requestAnimationFrame(this.loop)

    }
    pause(){
        this.isRunning=false
        this.lastFrame=null;
    }
    resetTimer(){
        this.elapsedTicks=0
        this.lastFrame=null;
        this.damageProgressDisplay.style.strokeDashoffset=100;
    }
}
class endRoundStats{
    constructor(errors, accuracy, wpm, maxStreak, backspaces){
        this.errors=errors;
        this.accuracy=accuracy;
        this.wpm=wpm;
        this.maxStreak=maxStreak;
        this.backspaceCount=backspaces;
    }
    isFlawless(){
        return (this.accuracy===100&&this.backspaceCount===0)
    }
    isPerfected(){
        return (this.accuracy===100 && this.backspaceCount!==0)
    }
    isFlow(){
        return this.accuracy>60&&this.accuracy<=100&&this.backspaceCount===0
    }
    // isHighStreak(){
    //     return this.maxStreak>=wordCount/1.5
    // }
    getWpmTier(){
        if (this.wpm>=100){
            return "WPM: "+this.wpm
        }
        else if (this.wpm>=75){
            return "WPM: "+this.wpm
        }
        else if (this.wpm>=60){
            return "WPM: "+this.wpm
        }
        else if (this.wpm>=40){
            return "WPM: "+this.wpm
        }
        else if (this.wpm>=20){
            return "WPM: "+this.wpm
        }
        else{
            return "WPM: "+this.wpm
        }
    }
}


async function endRound(stats) {
    playerHealth.pause()
    playerBoss.stop()
    playerHealth.resetTimer()
    const popupStack =document.getElementById("popup-stack")
    popupStack.innerHTML=""
    const earnedStats=[]
    const wpmTier=stats.getWpmTier()

    if(stats.isFlawless()){
        earnedStats.push({
            text: "Flawless! (100% Accuracy, 0 Backspaces)",
            color: "#FBBF24",
            coins: 5
            //#D97706
        })
    }else if(stats.isPerfected()){
        earnedStats.push({
            text: "Perfected! (100% Accuracy)",
            color: "#CBD5E1",
            coins: 3
            //#64748B
        })
    }else if(stats.isFlow()){
        earnedStats.push({
            text: "Pure Flow! (0 Backspaces)",
            color: "#22D3EE",
            coins: 2
            //#0891B2
        })
    }else{
        earnedStats.push({
            text: "Accuracy: "+stats.accuracy+"%",
            color: "#4ADE80",
            coins: stats.accuracy>=90 ? 3: stats.accuracy>=80 ? 2: stats.accuracy>=65 ?1:0
            //#16A34A
        })
    }
    //  if (stats.isHighStreak()){}
        earnedStats.push({
            text:`Highest Streak: ${stats.maxStreak} words`,
            color: "#D97706",
            coins: stats.maxStreak>=25 ? 3: stats.maxStreak>=15 ? 2: stats.maxStreak>=5 ?1:0

        })
    
    earnedStats.push(
        {
            text: wpmTier,
            color: "#64748B",
            coins: stats.wpm>=100 ? 4: stats.wpm>=75 ? 3: stats.wpm>=60 ?2:stats.wpm>=20 ? 1:0

        }
    )
    if(playerBoss.isBoss){
        const counts={}
        playerBoss.activeModifiers.forEach(modifier=>{
        const title =modifier.title
        const currentCount=counts[title]||0;
        counts[title]=currentCount+1
        })
        const entries=Object.entries(counts)
        entries.forEach(entry=>{
            const title=entry[0]
            const quantity=entry[1]
            const match=bossModifier.find(modifier=>modifier.title===title)
            const coins=match.coins
            const label=quantity>1? title+" x"+quantity:title;
            earnedStats.push({
                text:label,
                color: "#fd3a3a",
                coins: coins*quantity
            })
        })
    }
    const isBossRound=playerBoss?.isBoss
    earnedStats.push({
        text: isBossRound? "Boss phrase bonus complete!":"Phrase complete!",
        color: isBossRound?"#b70606":"#16A34A",
        coins:isBossRound?10: 5
    })

    await wait(500)
    let skip=false;
    let shownCount=0

    const skipHint=document.getElementById("skip-hint")
    skipHint.style.display="block";
    const isSkip=(e)=>{
        if(e.code==="Space"){
            skip=true;
            playerCoins.setFastMode(true)
            // skipHint.style.display="none"
        }
    }

    window.addEventListener("keydown", isSkip);
    for(let x=0; x<earnedStats.length; x++){
        if (skip) break;
        const item=earnedStats[x]

        console.log(item.text)

        const popup=document.createElement("div")
        popup.className="stacked-popup";
        popup.style.color= item.color;
        popup.innerText=item.coins>0?item.text+" (+"+item.coins+" coins)":item.text
        popupStack.appendChild(popup)
    
        if(item.coins>0){
            playerCoins.queueCoins(item.coins);
        }
        shownCount++
    for (let x=0; x<1000; x+=50){
        if(skip) break;
        await wait(50)
    }
}
    if(skip){
        for (let x=shownCount; x<earnedStats.length; x++){
            const item=earnedStats[x]
            const popup=document.createElement("div")
            popup.className="stacked-popup";
            popup.style.color= item.color;
            popup.innerText=item.coins>0?item.text+" (+"+item.coins+" coins)":item.text
            popupStack.appendChild(popup)
            if(item.coins>0){
                playerCoins.queueCoins(item.coins);
            }
        }
    }

    window.removeEventListener("keydown", isSkip)
    skipHint.textContent="(press space to continue)"

    await waitSpaceBar();
    skipHint.style.display="none"
    skipHint.textContent="(press space to skip)"
    playerCoins.setFastMode(true)
    popupStack.innerHTML="";
    backspaceCount=0
    streak=0
    maxStreak=0
    updateStreakUI()
    if(round>0 &&round%2===0){
        if(playerBoss.isBoss){
            playerBoss.clearBossMode()
        }
        playerShop.resetReroll()
        playerShop.rollShop(4)
        playerShop.renderShopSlots()
        playerShop.renderShopCards()
        const gameBox=document.getElementById("game-box")
        const shopElement=document.getElementById("shop-stuff")
        shopElement.style.display="flex"
        requestAnimationFrame(()=>{
            gameBox.classList.add("shop-mode");
        })
        return
    }
    spawnNewPhrase()
}
function waitSpaceBar(){
    return new Promise((done)=>{
        const space=(e)=>{
        if (e.code==="Space"){
            window.removeEventListener("keydown", space)
            done()
        }
        }
        window.addEventListener("keydown", space)
    })
}



//INCORRECT
function onWordCompleteWithErrors(){
    streak=0;
    playerHealth.takeDamage(playerHealth.mistypeDamage, playerBoss.isBoss)
    updateStreakUI()

}
//CORRECT
function onWordCompleteWithoutErrors(){
    streak++;
    if(streak>maxStreak){
    maxStreak=streak}
    const earned=playerCoins.calcWordCoins(streak)
    playerCoins.queueCoins(earned)
    updateStreakUI()

}

function calcAccuracy(length,errors){
    const accuracy=Math.floor(((length-errors)/length)*100)
    return accuracy;
}

function calcWPM(length, gameStartTime, errors){
    const duration=(performance.now()-gameStartTime)/60000;
    if (duration===0){        return {rawWPM: 0, netWPM: 0, accuracy: 100};
    }
    const rawWPM=Math.floor((length/5)/duration);
    const netWPM=Math.floor(Math.max(0,(length-errors)/5)/duration)
    const accuracy=calcAccuracy(length,errors)

    return {rawWPM, netWPM, accuracy}
}
function updateStreakUI(){
    const container=document.getElementById("streak-stuff")
    const countDisplay=document.getElementById("streak-count")
    countDisplay.innerText=streak;
    container.classList.remove("flame-1", "flame-2", "flame-3")
    if(streak>0){
        countDisplay.classList.remove("change");
        //makes it reset
        void countDisplay.offsetHeight; 
        countDisplay.classList.add("change")
    }
    if(streak>=25){
        container.classList.add("flame-3")
    } else if (streak>=15){
        container.classList.add("flame-2")
    } else if (streak>=5){
        container.classList.add("flame-1")
    } 
}
function updateRoundUI(){
    const countDisplay=document.getElementById("round-count");
    countDisplay.innerText=round;

}
const playerHealth=new healthStuff(100, 5000)
const playerCoins=new coinStuff()
const playerBoss=new bossStuff()
playerBoss.updateRerollModifier()