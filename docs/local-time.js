/* Presentation and input in the device's IANA zone. Epoch milliseconds remain
   unchanged for ephemerides, lighting, photographs and the simulation clock. */
(function(root){
  'use strict';
  const pad=(n,size=2)=>String(n).padStart(size,'0');
  class PlanetaryLocalTime{
    constructor(){this.checkedAt=-Infinity;this.zone=null;this.refresh(0,true);}
    refresh(now=0,force=false){
      if(!force&&now-this.checkedAt<30000)return false;
      this.checkedAt=now;let zone=null;
      try{zone=new Intl.DateTimeFormat().resolvedOptions().timeZone||null;}catch(_){}
      if(this.formatter&&zone===this.zone)return false;
      this.zone=zone;
      this.formatter=new Intl.DateTimeFormat('es-AR',{...(zone?{timeZone:zone}:{}),dateStyle:'medium',timeStyle:'medium',hourCycle:'h23'});
      return true;
    }
    format(ms){return this.formatter.format(new Date(ms));}
    offset(ms){
      const minutes=-new Date(ms).getTimezoneOffset(),sign=minutes<0?'−':'+';
      return 'UTC'+sign+pad(Math.floor(Math.abs(minutes)/60))+':'+pad(Math.abs(minutes)%60);
    }
    label(ms){return 'HORA LOCAL · '+this.offset(ms);}
    input(ms){
      const d=new Date(ms);if(!Number.isFinite(d.getTime())||d.getFullYear()<1)return '';
      return pad(d.getFullYear(),4)+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())+(d.getSeconds()?':'+pad(d.getSeconds()):'');
    }
    parse(value,reference=null){
      // An unchanged field preserves its instant during a repeated DST hour.
      if(Number.isFinite(reference)&&this.input(reference)===value)return reference;
      const m=/^(\d{4,6})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
      if(!m)return NaN;
      const [year,month,day,hour,minute,second]=m.slice(1).map((n,i)=>i===5&&!n?0:Number(n));
      if(year<1||month<1||month>12||day<1||day>31||hour>23||minute>59||second>59)return NaN;
      const d=new Date(0);d.setFullYear(year,month-1,day);d.setHours(hour,minute,second,0);
      // Date normalizes invalid calendar dates and DST gaps. Reject them.
      return d.getFullYear()===year&&d.getMonth()===month-1&&d.getDate()===day&&d.getHours()===hour&&d.getMinutes()===minute&&d.getSeconds()===second?d.getTime():NaN;
    }
  }
  root.PlanetaryLocalTime=PlanetaryLocalTime;
})(globalThis);
