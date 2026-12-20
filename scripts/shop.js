class shopStuff{
    constructor(inv, upgrades=shopUpgrades, system={}){
        this.inventory=inv
        this.upgrades=upgrades
        this.currentOptions=[]
        this.updateSlots()
        this.slotsBar=document.getElementById("slots-bar")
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
updateSlots(){
    while (this.inventory.equipped.length<this.inventory.maxSlots){
        this.inventory.equipped.push({item: null})
    }
    while (this.inventory.equipped.length>this.inventory.maxSlots){
        this.inventory.equipped.pop()
    }
}
renderShopSlots(){
    this.updateSlots()
    this.slotsBar.innerHTML=""
    this.inventory.equipped.forEach((entry,index) => {
    const slotElement=document.createElement("div")
    slotElement.className="equip-slot";
    //ms
    slotElement.style.transitionDelay=index*70+"ms"
    if(entry.item){
    slotElement.classList.add("filled")

    //title
    const titleElement=document.createElement("span")
    titleElement.className="slot-title"
    titleElement.textContent=entry.item.title
    slotElement.appendChild(titleElement)
    //sell
    const sell=document.createElement("div")
    }
    this.slotsBar.appendChild(slotElement)
    requestAnimationFrame(()=>{
slotElement.classList.add("mount")        })
    

    });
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
            this.renderShopSlots()

            return true
        }
        playerCoins.removeCoins(item.cost)
        item.effect(this.inventory)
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
        return true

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




const shop=new shopStuff(inventory, shopUpgrades)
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

