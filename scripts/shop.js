class shopStuff{
    constructor(inventory, upgrades=shopUpgrades){
        this.inventory=inventory
        this.upgrades=upgrades
        this.currentOptions=[]

    }
    rollShop(count=4, allowDuplicates=false){
        //copy array
        const pool=[...this.upgrades]
        const rolled=[]
        while(rolled.length<count){
            const random=Math.floor(Math.random()*pool.length)
            //splice gets the removed item
            const picked=allowDuplicates?pool[random]:pool.splice(random,1)[0]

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

const shopUpgrades=[
    // < is green ||||| > is red
    // Food items available in the shop
    {id:"bread", title:"Bread", type: "food", rarity: "common", cost:15, 
        effect: ()=>{},
        lines:["<+10 heal"]},
    { id:"apple",title:"Apple", type: "food", rarity: "uncommon", cost:30, 
        effect: ()=>{},
        lines: ["<+25 heal" ]},
    { id:"sandwich",title:"Sandwich", type: "food", rarity: "rare", cost:50, 
        effect: ()=>{},
        lines:["<+50 heal"]},
    { id:"plum",title:"Plum", type: "food", rarity: "mythic", cost:70, 
        effect: ()=>{},
        lines:["<Heal 65% of your max HP"]},
    { id:"dragonfruit",title:"Dragon Fruit", type: "food", rarity: "legendary", cost:120,
        effect: ()=>{},
        lines:["<Heal 100% of your max HP"]},
    //Unique food items
     { id:"Fruit Bowl",title:"Fruit Bowl", type: "equipment", rarity: "rare", cost:80,
        effect: ()=>{},
        header:["onFoodEat"],
        lines:["<+10 max HP"]},
    { id:"Fruit Salad",title:"Fruit Salad", type: "equipment", rarity: "rare", cost:80,
        effect: ()=>{},
        header:["onGainMaxHP"],

        lines:["<Heal the same amount"]},

    //Equipments items for economy
    { id:"zxq",title:"Z, X, Q", type: "equipment", rarity: "common", cost:30,
        effect: ()=>{}, 
        lines:["<+1 coin when word contains Z, X, or Q"]},
    { id:"jvk",title:"J, V, K", type: "equipment", rarity: "common", cost:40,
        effect: ()=>{},
         lines:["<+1 coin when word contains J, V, or K"]},
    { id:"ghw",title:"G, H, W", type: "equipment", rarity: "uncommon", cost:60,
        effect: ()=>{},
        lines:["<+1 coin when word contains G, H, or W"]},
    { id:"bpy",title:"B, P, Y", type: "equipment", rarity: "rare", cost:80,
        effect: ()=>{},
        lines:["<+1 coin when word contains B, P, or Y"]},
    { id:"fmd",title:"F, M, D", type: "equipment", rarity: "mythic", cost:100,
        effect: ()=>{},
        lines:["<+1 coin when word contains F, M, or D"]},
    { id:"ae",title:"A, E", type: "equipment", rarity: "legendary", cost:250,
        effect: ()=>{},
        lines:["<+1 coin when word contains A or E"]},
    { id:"6+",title:"6+ words", type: "equipment", rarity: "uncommon", cost:40,
        effect: ()=>{},
        lines:["<+1 coin when word has 6 or more letters"]},
    { id:"5+",title:"5+ words", type: "equipment", rarity: "mythic", cost:100,
        effect: ()=>{},
        lines:["<+1 coin when word has 5 or more letters"]},
    { id:"4+",title:"4+ words", type: "equipment", rarity: "legendary", cost:200,
        effect: ()=>{},
        lines:["<+1 coin when word has 4 or more letters"]},
    //Unique economy items
    { id:"+1coin",title:"Coin Master", type: "equipment", rarity: "legendary", cost:100,
        effect: ()=>{},
        header:["onWordComplete"],
        lines:["<+1 coin"]},
    { id:"+5pack",title:"Coin Packet", type: "equipment", rarity: "uncommon", cost:40,
        header:["onRoundComplete"],
        effect: ()=>{},
        lines:["<+5 coins phrase bonus"]},
    


    //random stuff
    { id:"cocoa",title:"Cocoa", type: "food", rarity: "uncommon", cost:30,
        effect: ()=>{},
        lines:["<Restore happy freeze"]},
    { id:"medaldetector",title:"Medal Detector", type: "equipment", rarity: "uncommon", cost:40,
        effect: ()=>{},
        header:["onRoundComplete","oneOf"],
        lines:["<Spawn a random Common equipment", "<Spawn a random Uncommon equipment"]},
    { id:"turnip",title:"Turnip", type: "food", rarity: "uncommon", cost:30,
        effect: ()=>{},
        header:[],
        lines:["<+300 max health"]},
    { id:"cupcake",title:"Cupcake", type: "food", rarity: "uncommon", cost:30,
        effect: ()=>{},
        header:[],
        lines:["<+30 max health"]},
    { id:"mushroom",title:"Mushroom", type: "food", rarity: "common", cost:10,
        effect: ()=>{},
        header:["oneOf"],
        lines:["<+20 coins",">-1s Happy freeze duration"]},
    { id:"sunniva",title:"Sunniva", type: "equipment", rarity: "common", cost:20,
        effect: ()=>{},
        header:["0onBossVictory","1onHappyFreeze"],
        lines:["<+5 coins phrase bonus",">Destroy this item"]},
    { id:"stopwatch",title:"Stopwatch", type: "equipment", rarity: "common", cost:20,
        effect: ()=>{},
        header:["onBoss","onTimerLeft10"],
        lines:["<+2 coins phrase bonus"]},
    { id:"rabbitsfoot",title:"Rabbit's Foot", type: "equipment", rarity: "uncommon", cost:40,
        effect: ()=>{},
        header:["onWordIncorrect"],
        lines:["<20% chance to not reset streak"]},
    { id:"oyster",title:"Oyster", type: "food", rarity: "uncommon", cost:20,
        effect: ()=>{},
        header:["oneOf"],
        lines:["+0 gold","+1 gold","<+3 gold","<+4 gold"]},
    { id:"tomatosoup",title:"Tomato Soup", type: "food", rarity: "rare", cost:40,
        effect: ()=>{},
        header:[],
        lines:["<+2 seconds in boss rounds"]},
    { id:"defibrillator",title:"Defibrillator", type: "equipment", rarity: "rare", cost:80,
        effect: ()=>{},
        header:["onDeath"],
        lines:["<Survive with 20 health","Destroy this item"]},
    { id:"keycounter",title:"Key Counter", type: "equipment", rarity: "uncommon", cost:30,
        effect: ()=>{},
        header:["on100Letters"],
        lines:["<+2 gold"]},
    { id:"toast",title:"Toast", type: "food", rarity: "uncommon", cost:20,
        effect: ()=>{},
        header:[],
        lines:["<+1.1x tick time"]},
     { id:"solstice",title:"Solstice", type: "equipment", rarity: "uncommon", cost:30,
        effect: ()=>{},
        header:["onRoundComplete","oneOf"],
        lines:["<+20 gold phrase bonus","Destroy this item"]},
    { id:"garlictoast",title:"Garlic Toast", type: "food", rarity: "rare", cost:50,
        effect: ()=>{},
        header:[],
        lines:["<+1.25 tick time"]},
    { id:"goldtooth",title:"Gold Tooth", type: "equipment", rarity: "common", cost:20,
        effect: ()=>{},
        header:["0equipped","1onRoundComplete"],
        lines:["Sells for 1","<+1 sell value on this item"]},
    { id:"papercutter",title:"paperCutter", type: "equipment", rarity: "uncommon", cost:30,
        effect: ()=>{},
        header:["0equipped","1onFlawless"],
        lines:["<-1 word in phrase","<-1 word"]},
]
const inventory={}
const shop=new shopStuff(inventory, shopUpgrades)


console.log("Sunniva:", shop.decodeItem(shopUpgrades.find(n=>n.id==="sunniva")))
//  { id:"mushroom",title:"Mushroom", type: "food", rarity: "common", cost:10,
//         effect: ()=>{},
//         header:["oneOf"],
//         lines:["<+20 coins",">-1s Happy freeze duration"]},
console.log("Mushroom:", shop.decodeItem(shopUpgrades.find(n=>n.id==="mushroom")))

const offerings=shop.rollShop(4);
console.log(offerings.map(item=>`${item.title} (${item.rarity}) - ${item.cost}coins`))