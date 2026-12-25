import {directStory,places,validateDirection} from './direction.mjs'
import assert from 'node:assert/strict'
function story(messages,cast=[0,2],place='Auto'){
 const raw=messages.map((text,i)=>({actor:cast[i%cast.length],text,action:'Auto',shot:'Two shot'}))
 const plan={cast,id:'test',place,lines:raw.map((l,i)=>({...l,sceneId:'test-'+(i+1)}))}
 directStory(plan,raw)
 return plan
}
for(const p of places)assert.equal(story(['Good morning'],[0],p).lines[0].location,p)
const journey=story(['Shall we go to the flower shop?','We are driving the car.','How far now?','We arrived!','Pick up the bouquet.','Give you this.','Put it back.','That was fun!'])
assert.deepEqual(journey.lines.map(l=>l.location),['Street','Car travel','Car travel',...Array(5).fill('Flower shop')])
assert.deepEqual(journey.lines.map(l=>l.owner),[null,null,null,null,0,2,2,null])
assert.equal(story(['We are not driving a car']).lines[0].vehicle,null)
assert.equal(story(['Tomorrow we could go to the beach.']).lines[0].location,'Street')
assert.equal(story(['பூக்கடைக்கு போகலாமா?','பைக்கில் போறோம்','வந்தாச்சு']).lines[2].location,'Flower shop')
assert.equal(story(['We are on the train']).lines[0].vehicle,'Train')
assert.throws(()=>story(['We are riding a motorcycle'],[0,2,3]))
journey.lines[1].positions[0].pose='Stand'
assert.throws(()=>validateDirection(journey))
journey.lines[1].positions[0].pose='Seated'
journey.lines[4].props=[]
assert.throws(()=>validateDirection(journey))
console.log('Location, transit, ownership and rejection checks passed')
