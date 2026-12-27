export const events = [
 {title:'Nebel am Morgen',detail:'Die Sicht ist schlecht. Wie bereitest du den Flugtag vor?',a:['Bodenbetrieb verstärken',280,0,3],b:['Normalbetrieb',0,1,-2]},
 {title:'Kongress in der Stadt',detail:'Mehr Reisende werden erwartet. Wie nutzt du die Nachfrage?',a:['Zusätzliche Werbung',220,0,5],b:['Ohne Werbung',0,0,0]},
 {title:'Gepäckanlage streikt',detail:'Die Technik macht Probleme. Das Team braucht eine Entscheidung.',a:['Sofort reparieren',320,0,3],b:['Verspätungen hinnehmen',0,1,-2]},
 {title:'Fracht unter Zeitdruck',detail:'Ein Expressauftrag trifft ein. Ein guter Service kann den Ruf stärken.',a:['Sonderschicht einplanen',250,0,4],b:['Üblichen Betrieb fortsetzen',0,0,0]}
]
export function currentEvent(s) {
 if(s.week<2)return null
 return events[(s.week-2)%events.length]
}
export function chooseEvent(s,choice) {
 const event=currentEvent(s)
 if(!event||s.flight||s.eventWeek===s.week||!['a','b'].includes(choice))return false
 const option=event[choice]
 if(option[1]>0&&s.cash<option[1])return false
 s.cash-=option[1]
 s.eventWeek=s.week
 s.eventDelay=option[2]
 s.eventReputation=option[3]
 s.eventChoice=choice
 return true
}
