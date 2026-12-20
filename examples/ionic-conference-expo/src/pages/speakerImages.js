// The speaker photos of data.json (profilePic '/assets/img/speakers/<name>.jpg'), bundled with the app.
const IMAGES = {
  '/assets/img/speakers/bear.jpg': require('../assets/img/speakers/bear.jpg'),
  '/assets/img/speakers/cheetah.jpg': require('../assets/img/speakers/cheetah.jpg'),
  '/assets/img/speakers/duck.jpg': require('../assets/img/speakers/duck.jpg'),
  '/assets/img/speakers/eagle.jpg': require('../assets/img/speakers/eagle.jpg'),
  '/assets/img/speakers/elephant.jpg': require('../assets/img/speakers/elephant.jpg'),
  '/assets/img/speakers/giraffe.jpg': require('../assets/img/speakers/giraffe.jpg'),
  '/assets/img/speakers/iguana.jpg': require('../assets/img/speakers/iguana.jpg'),
  '/assets/img/speakers/kitten.jpg': require('../assets/img/speakers/kitten.jpg'),
  '/assets/img/speakers/lion.jpg': require('../assets/img/speakers/lion.jpg'),
  '/assets/img/speakers/mouse.jpg': require('../assets/img/speakers/mouse.jpg'),
  '/assets/img/speakers/puppy.jpg': require('../assets/img/speakers/puppy.jpg'),
  '/assets/img/speakers/rabbit.jpg': require('../assets/img/speakers/rabbit.jpg'),
  '/assets/img/speakers/turtle.jpg': require('../assets/img/speakers/turtle.jpg'),
};

export const speakerImage = (profilePic) => IMAGES[profilePic];
