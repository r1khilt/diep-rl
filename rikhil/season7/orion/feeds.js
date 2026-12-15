// The candidate gets the local arena's optional bot-side handicap.
// The rival always acts on every source frame, without artificial delay.
// Keep these settings separate from historical symmetric panels.
const solo=(inputTicks,stride=2,condition='arena',extra={})=>({
  condition,transport:{stride,inputTicks,...extra},rivalTransport:{}
})
export const soloFeeds=Object.freeze({
  arenaFull:solo(0,1),arenaHalf:solo(0),arenaOne:solo(1),arenaTwo:solo(2),
  arenaThree:solo(3),arenaFive:solo(5),arenaSeven:solo(7),arenaEight:solo(8),
  arenaTen:solo(10),openFive:solo(5,2,'open'),openEight:solo(8,2,'open'),
  centerFive:solo(5,2,'standard'),centerEight:solo(8,2,'standard'),
  slowFive:solo(5,2,'danny'),slowEight:solo(8,2,'danny'),
  arenaLoss:solo(4,1,'arena',{drop:.2}),
  soloJitter:solo(2,1,'standard',{viewTicks:2,jitterTicks:2}),
  soloLoss:solo(2,1,'standard',{viewTicks:2,drop:.2}),
  soloBurst:solo(2,1,'danny',{viewTicks:2,jitterTicks:2,drop:.2,burst:4}),
  soloDrop:solo(3,1,'arena',{viewTicks:1,jitterTicks:1,drop:.08,burst:2})
})
