class shopStuff{
    constructor(inv, upgrades=shopUpgrades, system={}){
        this.inventory=inv
        this.upgrades=upgrades
        this.currentOptions=[]
        this.updateSlots()
        this.slotsBar=document.getElementById("slots-bar")
        this.nextRoundButton=document.getElementById("next-round")
        this.nextRoundButton.addEventListener("click",()=>{
            this.exitShop()
        })
        this.baseRerollCost=10
        this.rerollCost=10
        this.rerollShopButton = document.getElementById("reroll-shop")
        this.rerollShopButton.addEventListener("click", ()=>{
            if(playerCoins.coins<this.rerollCost)return
            playerCoins.removeCoins(this.rerollCost)
            this.rerollCost*=2
            this.rollShop(4)
            this.renderShopCards()

            this.updateReroll()
        })
        this.updateReroll()
        // this.slotHoverCard=document.getElementById("slot-hover-card")

    }

// id:
// title:
// type:
// isFood:
// rarity:
// cost:
// sellValue:
// bonusSell:
// oneOf:
// triggers:
// lines:
// raw:
hideHoverCard(){

}
showHoverCard(){
    
}
updateReroll(){
    const able=playerCoins.coins>=this.rerollCost
        this.rerollShopButton.classList.toggle("disabled", !able)
        this.rerollShopButton.replaceChildren("REROLL "+this.rerollCost, createCoin("1rem"))
}
updateSlots(){
    while (this.inventory.equipped.length<this.inventory.maxSlots){
        this.inventory.equipped.push({item: null})
    }
    while (this.inventory.equipped.length>this.inventory.maxSlots){
        this.inventory.equipped.pop()
    }
}
resetReroll(){
    this.rerollCost=this.baseRerollCost
    this.updateReroll()
}
renderShopSlots(transform=true){
    this.updateSlots()
    this.slotsBar.innerHTML=""
    this.inventory.equipped.forEach((entry,index) => {
    const slotElement=document.createElement("div")
    slotElement.className="equip-slot";
    //ms
    
    if(entry.item){
    slotElement.classList.add("filled")

    //title
    const titleElement=document.createElement("span")
    titleElement.className="slot-title"
    titleElement.textContent=entry.item.title
    slotElement.appendChild(titleElement)
    //sell
    const sellButton=document.createElement("span")
    sellButton.className="slot-sell-button"

    const sellAmount=Math.floor(entry.item.cost/2)
    sellButton.append(`SELL +${sellAmount}`,createCoin("0.8rem"))
    sellButton.addEventListener("click",(e)=>{
        e.stopPropagation()
        this.sellItem(index,0)
    })
    slotElement.appendChild(sellButton)
    }
    this.slotsBar.appendChild(slotElement)
    if(transform){
        slotElement.style.transitionDelay=index*70+"ms"
    requestAnimationFrame(()=>{
slotElement.classList.add("mount")        })
    }else{
        slotElement.classList.add("mount")  

    }
    });

}
exitShop(){
    const gameBox=document.getElementById("game-box")
    const shopElement=document.getElementById("shop-stuff")
    gameBox.classList.remove("shop-mode")
    shopElement.style.display="none"
    spawnNewPhrase()
}
buyItem(id){
        this.updateSlots()
        const item= this.upgrades.find(upgrade=>upgrade.id===id)
        if(!item)return false;
        if (playerCoins.coins<item.cost) return false;

        //foods dont take space
        if(item.type!=="food"){
            //returns -1 if not found
            const emptySlot=this.inventory.equipped.findIndex(slot=>slot.item===null)
            if(emptySlot===-1) return false
            playerCoins.removeCoins(item.cost)
            this.inventory.equipped[emptySlot].item={ ...this.decodeItem(item), slotIndex: emptySlot}
            this.renderShopSlots(false)

        }else{
        playerCoins.removeCoins(item.cost)
        item.effect(this.inventory)
        }
        const remove=this.currentOptions.findIndex(option=>option.id===id)
        if(remove!==-1){
        this.currentOptions.splice(remove,1)
        }
        this.renderShopCards(false)
        return true
    }

sellItem(slotIndex, bonusCoins=0){
        this.updateSlots()
        const slot= this.inventory.equipped[slotIndex]
        if(!slot) return false
        if(!slot.item) return false

        const total=slot.item.sellValue+bonusCoins

        playerCoins.queueCoins(total)
        slot.item=null
        this.renderShopSlots(false)
        return true

    }
createCard(item,{showAction, onBuy}={}){
    const card=document.createElement("div")
    card.className=`shop-card ${item.rarity}`;
    
    //title
    const titleElement=document.createElement("div")
    titleElement.className="card-title"
    titleElement.textContent=item.title
    card.appendChild(titleElement)

    //rarity
    const rarityElement=document.createElement("div")
    rarityElement.className="card-rarity"
    rarityElement.textContent=item.rarity.toUpperCase()
    card.appendChild(rarityElement)

    //image
    const imageElement=document.createElement("div")
    imageElement.className="card-image"

    card.appendChild(imageElement)
    //headers
    // lineIndex: null,
    //eventName: str,
    // appliesToAllLines: true,
    // raw: tag
    const headerBox=document.createElement("div")
    headerBox.className="card-headers"
    const tags=[]
    //put in all the names for the headers
    const rawHeader=item.raw?.header||[]
    const triggerAllLines=item.triggers.some(trigger=>trigger.appliesToAllLines&&trigger.eventName==="equipped")
    if(!item.isFood&&(rawHeader.length===0||triggerAllLines)){
        tags.push("EQUIPPED")
    }
    if(item.isFood){
        tags.push("ON EATEN")
    }
    if(item.oneOf){
        tags.push("ONE OF")
    }
    console.log(item.raw.header)
    
    for (const trigger of item.triggers){
        if(trigger.appliesToAllLines&&trigger.eventName!=="equipped"&&!tags.includes(trigger.eventName)){
            tags.push(trigger.eventName)
        }
    }
    for(const tag of tags){
        const pill=document.createElement("span")
        pill.className="card-trigger"
        pill.textContent=tag
        headerBox.appendChild(pill)
    }
    if(tags.length>0){
        card.appendChild(headerBox)
    }

    const lines =item.lines
    const hasPerLineHeaders=lines.some(line=>line.triggers.length>0)
    const separateBlocks=item.oneOf||hasPerLineHeaders
    
    //lines and the header (fix)
    //makes it a function so i can use many times
    const makeLineContent=(line)=>{
    const lineElement=document.createElement("div")
        lineElement.className=`card-line tone-${line.toneName}`
        
        // const pill=document.createElement("span")
        // pill.className="card-line-trigger"
        // pill.textContent=name
        // lineElement.appendChild(pill)            
        
 const textSpan=document.createElement("span")
    textSpan.textContent=`• ${line.text}`
    lineElement.appendChild(textSpan)
    return lineElement
    }
    const makeLineTrigger=(line)=>{
        if(line.triggers.length===0) return null
        const all=document.createElement("span")
        all.className="card-line-trigger"
        all.textContent=line.triggers.join(" • ")
        return all
    }

    const scrollBox=document.createElement("div")
    scrollBox.className="card-lines-scroll"
    if(separateBlocks){
        const separateBox=document.createElement("div")
        separateBox.className=item.oneOf?"card-lines-list oneof":"card-lines-list"
        for (const line of lines){
            const box=document.createElement("div")
            box.className="card-line-box"
            const all=makeLineTrigger(line)
                if(all){
                    box.classList.add("has-header")
                    box.appendChild(all)
                }
            box.appendChild(makeLineContent(line))
            separateBox.appendChild(box)
        }
        scrollBox.appendChild(separateBox)
    }else{
        const combinedBox=document.createElement("div")
        combinedBox.className="card-lines"
    for (const line of item.lines){
       combinedBox.appendChild(makeLineContent(line))
    }
    scrollBox.appendChild(combinedBox)

    }
    card.appendChild(scrollBox)

    


    //action

    if(showAction){
        const actionButton=document.createElement("div")
    actionButton.className="card-action"
    const able=playerCoins.coins>=item.cost
    actionButton.classList.toggle("disabled",!able)
    const labelSpan=document.createElement("span")

    labelSpan.textContent=item.isFood?`EAT ${item.cost}`:`BUY ${item.cost}`
    const coinIcon=createCoin("0.7rem")
    actionButton.append(labelSpan,coinIcon)
    actionButton.addEventListener("click",()=>{
        onBuy(item)
    })
    card.appendChild(actionButton)
}
    return card
}
    renderShopCards(transform=true){
        const cardsBox=document.getElementById("shop-cards");
        cardsBox.innerHTML=""
        this.currentOptions.forEach((item, index)=>{
            const card=this.createCard(item,{showAction:true,onBuy:()=>{
                this.buyItem(item.id)
            }})
            if(transform){
            card.style.transitionDelay=index*200+"ms"
            cardsBox.appendChild(card)
        requestAnimationFrame(()=>{
            card.classList.add("mount")        
        })
    }else{
                card.classList.add("mount")        
            cardsBox.appendChild(card)

    }
    

    });

    }
    rollShop(count=4, allowDuplicates=false, weights=null){
        this.updateSlots()
        //allowdup and weights for later use 
        const rarityWeights=weights||{
            //100-45=55 55-25= 30 30-15 =15 15-
            common: 59.2,
            uncommon: 25,
            rare: 15,
            mythic: 0.8,
            legendary: 0,
        }
        //gets the id for every upgrade
        const equippedIds= new Set(this.inventory.equipped.filter(slot=>slot.item!==null)
    .map(slot=>slot.item.id))

        //asymptotic lerp, r1 current weights, r15 lengendary 5%, rInfinity uniform 20% later
        //copy array
        const pool=allowDuplicates?[...this.upgrades]:
        this.upgrades.filter(item=>item.type==="food"|| !equippedIds.has(item.id))

        const rolled=[]
        //call weightedItem(argument)
        const pickRarity=(options)=>{
            //this just filters
            const activeTiers=Object.entries(rarityWeights).filter(([rarity,weight])=>
                options.some(item=>item.rarity===rarity) && weight>0
            )
           if (activeTiers.length===0)return null;
            //array.reduce((accumulator, currentValue) => accumulator + currentValue, initialValue,);
            const totalWeight=activeTiers.reduce((total, [,current])=> total +current,0)
            //fitness proportionate selection
            let roll=Math.random()*totalWeight;
            for (const [rarity, weight] of activeTiers){
                roll-=weight;
                if (roll<=0){
                    return rarity;
                }
            }
            return activeTiers[activeTiers.length-1][0];
        }
        while(rolled.length<count && pool.length>0){
            const chosen=pickRarity(pool)
            //splice gets the removed item
            const matching=pool.map((item,index)=>(item.rarity===chosen?index:-1)).filter(index=>index!==-1)
            
            const poolIndex=matching.length>0? matching[Math.floor(Math.random()*matching.length)]:
            Math.floor(Math.random()*pool.length);
            const picked=allowDuplicates?pool[poolIndex]:pool.splice(poolIndex,1)[0]

            rolled.push(this.decodeItem(picked))
        }
        this.currentOptions=rolled
        return this.currentOptions
    }
    //all decoding from the array
    decodeLine(line){
        if(line.startsWith("<")){
            return {tone:"<", toneName:"good", text: line.slice(1), raw: line}
        }
        if(line.startsWith(">")){
            return {tone:">", toneName:"bad", text: line.slice(1), raw: line}
        }
        return {tone:"", toneName:"neutral", text: line, raw: line}

    }
    decodeHeader(header=[]){
        let oneOf=false;
        const triggers=[]
        //makes tag for each of header- better version of for each
        for (const tag of header){
            if (tag==="oneOf"){
                oneOf=true;
                continue;
            }
            if (!tag)continue;
            const str=String(tag)
            const num=parseInt(str,10)
            if(!Number.isNaN(num)){
                //usually 1
                const digitsLength=String(num).length
                const eventName=str.slice(digitsLength)

                triggers.push({
                    lineIndex: num,
                    eventName: eventName,
                    appliesToAllLines: false,
                    raw: tag
                })

            } else{
                triggers.push({
                lineIndex: null,
                eventName: str,
                appliesToAllLines: true,
                raw: tag
                })
            }
        }

        return {triggers, oneOf, raw:header}
    }
    decodeAll(list=this.upgrades){
        return list.map(item=>this.decodeItem(item))
    }
    decodeItem(item){
        const decodeHeader=this.decodeHeader(item.header)
        //this grabes the eventname from decodeheader()
        const lines=(item.lines).map((line, index)=>({
            ...this.decodeLine(line),index,
            triggers: decodeHeader.triggers.filter(t=>t.lineIndex===index).map(t=>t.eventName)
        }))
        const baseCost=item.cost
        const baseSell=Math.floor(item.cost/2)
        return{
            id: item.id,
            title: item.title,
            type: item.type,
            isFood: item.type==="food",
            rarity: item.rarity,
            cost:baseCost,
            sellValue: baseSell,
            oneOf: decodeHeader.oneOf,
            triggers: decodeHeader.triggers,
            lines: lines,
            raw: item
        }
    }


}

function createSlots(maxSlots=5){
    const slots=[]
    for (let i=0; i< maxSlots; i++){
        slots.push({item:null});
    }
    return slots
}
const inventory={
    maxSlots:5,
    equipped: createSlots(5)
}




const playerShop=new shopStuff(inventory, shopUpgrades)
//tests

// // window.addEventListener("click",()=>{
// const counts = {};

// for (let i = 0; i < 1000; i++) {
//     const [item] = shop.rollShop(1, true);
//     counts[item.rarity] = (counts[item.rarity] || 0) + 1;
// }
// //test 1 amount of item per rarity affects results
// //test 2 accurate
// console.log(counts);
// for (const [rarity, total] of Object.entries(counts)) {
//     console.log(`${rarity}: ${total} (${(total / 10).toFixed(1)}%)`);
// }
// // })
// console.log("Sunniva:", shop.decodeItem(shopUpgrades.find(n=>n.id==="sunniva")))
// //  { id:"mushroom",title:"Mushroom", type: "food", rarity: "common", cost:10,
// //         effect: ()=>{},
// //         header:["oneOf"],
// //         lines:["<+20 coins",">-1s Happy freeze duration"]},
// console.log("Mushroom:", shop.decodeItem(shopUpgrades.find(n=>n.id==="mushroom")))
// console.log("Metal Detector:", shop.decodeItem(shopUpgrades.find(n=>n.id==="metaldetector")))
// console.log("Bread:", shop.decodeItem(shopUpgrades.find(n=>n.id==="bread")))

// const offerings=shop.rollShop(4);
// console.log(offerings.map(item=>`${item.title} (${item.rarity}) - ${item.cost}coins`))

