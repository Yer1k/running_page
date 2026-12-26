import Stat from '../Stat';
import useActivities from '../../hooks/useActivities';
import { DIST_UNIT, M_TO_DIST } from '../../utils/utils';
import {
  translateCityName,
  translateCountryName,
} from '../../utils/cityTranslation';

const CitiesStat = ({ onClick }: { onClick: (_city: string) => void }) => {
  const { countryCities } = useActivities();

  return (
    <div className="cursor-pointer">
      <section>
        {Object.entries(countryCities).map(([country, citiesInCountry]) => {
          const citiesArr = Object.entries(citiesInCountry);
          citiesArr.sort((a, b) => b[1] - a[1]);
          const total = citiesArr.reduce((sum, [, d]) => sum + d, 0);
          return (
            <div key={country} className="mb-4">
              <div className="mb-2 font-semibold">
                {translateCountryName(country)} •{' '}
                {(total / M_TO_DIST).toFixed(0)} {DIST_UNIT}
              </div>
              <div className="ml-4">
                {citiesArr.map(([city, distance]) => (
                  <Stat
                    key={city}
                    value={translateCityName(city)}
                    description={` ${(distance / M_TO_DIST).toFixed(0)} ${DIST_UNIT}`}
                    citySize={3}
                    onClick={() => onClick(city)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </section>
      <hr />
    </div>
  );
};

export default CitiesStat;
