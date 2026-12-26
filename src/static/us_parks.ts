// Parks and similar areas, matched by where an activity starts because the geocoder
// only returns trail, road and county names. Boxes are approximate and are
// [south, west, north, east]. Add a park here before visiting a new one.
interface USPark {
  name: string;
  boxes: [number, number, number, number][];
  // Gateway towns that fall inside a box but are outside the park
  towns?: string[];
}

export const US_PARKS: USPark[] = [
  {
    name: 'Yosemite National Park',
    boxes: [[37.49, -119.89, 38.19, -119.2]],
  },
  {
    name: 'Zion National Park',
    boxes: [[37.14, -113.23, 37.5, -112.86]],
    towns: ['Springdale'],
  },
  {
    name: 'Bryce Canyon National Park',
    boxes: [[37.45, -112.25, 37.7, -112.12]],
    towns: ['Bryce Canyon City'],
  },
  {
    name: 'Great Smoky Mountains National Park',
    boxes: [[35.43, -84.0, 35.72, -83.04]],
    towns: ['Gatlinburg'],
  },
  {
    // A narrow diagonal ridge, so follow Skyline Drive with small boxes
    name: 'Shenandoah National Park',
    boxes: [
      [38.13, -78.82, 38.27, -78.68],
      [38.21, -78.72, 38.35, -78.58],
      [38.29, -78.64, 38.43, -78.5],
      [38.37, -78.55, 38.51, -78.41],
      [38.45, -78.51, 38.59, -78.37],
      [38.52, -78.45, 38.66, -78.31],
      [38.59, -78.39, 38.73, -78.25],
      [38.68, -78.36, 38.82, -78.22],
    ],
  },
  {
    name: 'Glen Canyon National Recreation Area',
    boxes: [
      [36.866, -111.52, 36.886, -111.49],
      [36.915, -111.495, 36.945, -111.465],
    ],
  },
  { name: 'Antelope Canyon', boxes: [[36.855, -111.435, 36.915, -111.36]] },
  {
    name: 'Crowders Mountain State Park',
    boxes: [[35.19, -81.33, 35.26, -81.25]],
  },
  { name: 'Eno River State Park', boxes: [[36.055, -79.03, 36.095, -78.95]] },
  { name: 'Hanging Rock State Park', boxes: [[36.37, -80.31, 36.43, -80.2]] },
  {
    name: 'Mount Mitchell State Park',
    boxes: [[35.74, -82.29, 35.815, -82.24]],
  },
  { name: 'Raven Rock State Park', boxes: [[35.43, -78.97, 35.5, -78.87]] },
  { name: 'Table Rock State Park', boxes: [[35.0, -82.76, 35.07, -82.66]] },
  {
    name: 'William B. Umstead State Park',
    boxes: [[35.832, -78.81, 35.895, -78.745]],
  },
  { name: 'Lake Norman State Park', boxes: [[35.64, -80.96, 35.69, -80.91]] },
  { name: 'Lake Tahoe', boxes: [[38.9, -120.18, 39.27, -119.89]] },
];
