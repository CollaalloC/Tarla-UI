// A self-contained illustration for the demo message. Remote messages stay plain text.
import { ChevronRight, Flower2, Trees, Landmark } from 'lucide-react'
import { itinerary } from './demo.ts'

const blossoms = [[-2,26,1],[20,9,.85],[53,6,.86],[84,0,.7],[120,-8,.8],[12,58,.87],[40,42,.63],
  [74,23,.53],[105,25,.5],[79,57,.48],[48,85,.58],[8,102,.92],[23,137,.8],[62,145,.6],
  [485,154,.9],[529,145,.67],[572,131,.7],[610,116,1.25],[663,132,1],[718,102,1.4],[685,84,.67],[742,53,.82]]

function Panorama() {
  return <svg className="panorama" viewBox="0 0 740 156" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stopColor="#dceae6"/><stop offset=".62" stopColor="#fbf1d9"/><stop offset="1" stopColor="#eddbbc"/>
      </linearGradient>
      <linearGradient id="haze"><stop stopColor="#fff3da" stopOpacity=".08"/><stop offset=".29" stopColor="#faf2df" stopOpacity=".9"/><stop offset=".7" stopColor="#fff" stopOpacity="0"/></linearGradient>
      <g id="sakura">
        {Array.from({ length: 45 }, (_, i) => <circle key={i} cx={Math.sin(22.8*i)*Math.sqrt(i)*5}
          cy={Math.cos(22.8*i)*Math.sqrt(i)*3} r={4+(i*13%7)}
          fill={['#ef9990','#f2b0aa','#f5b6a7','#f8c5b9','#ffe0cc','#fbd0c3'][i%6]} />)}
        {Array.from({length: 28}, (_,i) => <circle key={'f'+i} cx={Math.sin(4.3*i)*36} cy={Math.cos(i*14)*22}
          r={i%3+0.9} fill={i%3===0?'#de807a':'#fff2dd'} />)}
      </g>
      <g id="storey">
        <path d="M-21 0H21V16H-21Z" fill="#a64835"/>
        <path d="M-16 2v10m8-10v10M0 2v10M8 2v10M16 2v10" stroke="#f9bc7a" strokeWidth="4"/>
        <path d="M-26 8h52m-52 3h52" stroke="#783b32" strokeWidth="1.5"/>
        <path d="M0-13Q-24 1-45-4L-36 2H36L45-4Q24 1 0-13" fill="#394e4c"/>
        <path d="M-42-2Q0 6 42-2" fill="none" stroke="#774337" strokeWidth="2.5"/>
      </g>
      <g id="tree"><path d="M0-44l-5 17h2l-6 13h3l-6 14H12L6-14h3L3-27h2Z"/></g>
    </defs>
    <path fill="url(#sky)" d="M0 0h740v156H0z"/>
    <circle cx="462" cy="58" r="30" fill="#f69b74" />
    <g stroke="#fff9ed" strokeWidth="3" strokeLinecap="round" opacity=".82">
      <path d="M359 34h80m-22 5h37m8 33h96m-12-45h79M130 32h92"/>
    </g>
    <path fill="#c2d1c2" d="M0 78L78 57 158 83 244 57 317 81 403 52 450 82 489 77 595 39 740 90V156H0Z"/>
    <path fill="#98b5ac" d="M0 108L88 88 195 101 266 81 350 99 401 83 435 93 492 71 565 87 680 47 740 53V156H0Z"/>
    <path fill="#658f83" d="M0 129L90 110 174 123 225 108 318 126 425 99 472 109 545 81 592 94 740 58V156H0Z"/>
    <path fill="#ecddbb" d="M0 139Q235 98 481 127l175 29H0Z"/>
    <g fill="#708275">{Array.from({length:31},(_,i)=>
      <path key={i} transform={'translate('+(i*19+60)+' '+(127+Math.sin(i)*6)+')'} d="M-8 0l5-6h15l8 6h-3v11H-5V0Z"/>)}</g>
    <path fill="url(#haze)" d="M0 0H740V156H0Z"/>
    <path fill="#386759" d="M0 139L62 128 130 149 210 156H740V89Q660 87 609 113Q540 106 445 139L316 156H0Z"/>
    {Array.from({ length: 38 }, (_,i) => <use key={i} href="#tree"
      fill={['#35685d','#386456','#4f7662','#63907b'][i%4]}
      transform={'translate('+(390+9.6*i)+' '+(155-i*1.4)+') scale('+(0.34+(i*13%11)/12)+')'}/>)}
    <g transform="translate(560 52)">
      <path d="M0-43v38" stroke="#594733" strokeWidth="2"/>
      {Array.from({length:8},(_,i)=><ellipse key={i} cy={-35+3*i} rx={1.2+i*.45} ry="1" fill="#805633"/>)}
      {[4,3,2,1,0].map(i => <use key={i} href="#storey" transform={'translate(0 '+(i*18)+') scale('+(0.82+i*.08)+' 1.15)'}/>)}
    </g>
    <path d="M-7 128Q40 67 43 21L86-3M25 78Q52 44 96 38L121 17M-8 65L33 20M739 147L680 103" fill="none" stroke="#734835" strokeWidth="4"/>
    {blossoms.map(([x,y,s],i) => <use key={i} href="#sakura" transform={'translate('+x+' '+y+') scale('+s+')'}/>)}
    <path d="M367 48q4-3 8 1 2-6 7-6m-33 19q5-1 7 3 4-5 8-4m26-27q4-1 6 2 3-5 7-4" fill="none" stroke="#555e54" strokeWidth="1.5"/>
    {Array.from({length:22},(_,i)=><ellipse key={i} fill="#ecaca1" rx="3.2" ry="1.6" transform={'translate('+(68+i*17)+' '+(Math.sin(i*4.8)*69+72)+') rotate('+i*42+')'}/>)}
  </svg>
}

export function Kyoto({ open }: { open: (index: number) => void }) {
  return <div className="trip">
    <div className="art"><Panorama /><div className="trip-title"><b>京都春日漫游</b><span>KYOTO · 3 DAYS</span></div></div>
    {itinerary.map((day, i) => {
      const Icon = [Flower2, Trees, Landmark][i]
      return <button key={day.day} onClick={() => open(i)} className="day">
        <span className={'day-icon day-' + i}><Icon /></span>
        <span className="day-name">{day.day}</span>
        <b>{day.area}</b><span className="stops">{day.stops}</span><ChevronRight />
      </button>
    })}
  </div>
}
