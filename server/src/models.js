import mongoose from "mongoose";
const {Schema,model}=mongoose;
export const User=model("User",new Schema({
 name:{type:String,required:true,trim:true,maxlength:60},
 email:{type:String,required:true,unique:true,lowercase:true,trim:true},
 passwordHash:{type:String,required:true},role:{type:String,enum:["fan","admin"],default:"fan"}
},{timestamps:true}));
export const Match=model("Match",new Schema({
 _id:String,teamA:{type:String,default:"India"},teamB:{type:String,default:"Australia"},
 status:{type:String,default:"live"},innings:{type:Number,default:1},nextSeq:{type:Number,default:1},
 score:{type:Number,default:0},wickets:{type:Number,default:0},legalBalls:{type:Number,default:0},
  currentBattingTeam:{type:String,default:"India"},
currentBowlingTeam:{type:String,default:"Australia"},
demoLeaseUntil:{type:Date,default:null}
},{timestamps:true}));
export const Ball=model("Ball",new Schema({
 matchId:{type:String,index:true,required:true},seq:{type:Number,required:true},innings:Number,
 over:Number,ballInOver:Number,batter:String,bowler:String,batterRuns:{type:Number,default:0},
 extras:{type:Number,default:0},extraType:String,totalRuns:Number,wicket:Boolean,wicketType:String,
 legal:Boolean,commentary:{type:String,default:""}
},{timestamps:true}));
Ball.schema.index({matchId:1,seq:1},{unique:true});
export const Prediction=model("Prediction",new Schema({
 matchId:String,userId:{type:Schema.Types.ObjectId,ref:"User"},innings:Number,over:Number,
 bucket:{type:String,enum:["0-5","6-10","11+"]},points:{type:Number,default:0},scored:{type:Boolean,default:false}
},{timestamps:true}));
Prediction.schema.index({matchId:1,userId:1,innings:1,over:1},{unique:true});
export const ChatMessage=model("ChatMessage",new Schema({
 matchId:String,userId:{type:Schema.Types.ObjectId,ref:"User"},name:String,text:{type:String,maxlength:500}
},{timestamps:true}));
export const Commentary=model("Commentary",new Schema({
 matchId:String,seq:Number,text:String,status:String
},{timestamps:true}));
Commentary.schema.index({matchId:1,seq:1},{unique:true});
