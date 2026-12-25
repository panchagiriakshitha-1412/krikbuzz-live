export const formatOvers=n=>`${Math.floor(n/6)}.${n%6}`;
export const bucketFor=n=>n<=5?"0-5":n<=10?"6-10":"11+";
export function scorePrediction(predicted,actual){
 const b=["0-5","6-10","11+"];
 if(predicted===actual)return 10;
 return Math.abs(b.indexOf(predicted)-b.indexOf(actual))===1?3:0;
}
