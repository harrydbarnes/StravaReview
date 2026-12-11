import { mixTracks } from './mixTracks';
import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import StoryViewer from './StoryViewer';
import { vibeTraits } from '../utils/dataProcessor';
import {
    PercentSlide,
    ElevationSlide,
    FuelSlide,
    TopSportsSlide,
    PaceSlide,
    SpeedSlide,
    SlowestSlide,
    ShortestSlide,
    HeatmapSlide,
    WeeklyPatternSlide,
    TopMonthsSlide,
    PersonalHighlightsSlide,
    YearOverYearSlide,
    NewActivitySlide,
    LocationSlide,
    FunStatsSlide,
    OlympicsSlide,
    SpotlightSlide,
    KudosSlide,
    VibeSlide,
    SummarySlide,
    DRAMATIC_DELAY,
    STAGGER_DELAY
} from './Slides';

// Calculate slide duration logic
const getListDuration = (count) => {
    // Leave two seconds to read the final item.
    if (!count) return 6000;
    const animationEnd = (DRAMATIC_DELAY + (count * STAGGER_DELAY));
    return (animationEnd + 2) * 1000;
};

const StoryContainer = ({ data, onClose }) => {

  const [extended,setExtended] = React.useState(false);
  const slides = useMemo(() => {
      if (!data) return [];

      const hasNewActivity = !!data.newActivity;
      const hasSpotlight = !!(data.mostLikedActivity || data.spotlightActivity);
      const hasPersonalHighlights = !!(data.personalHighlights && (
        data.personalHighlights.mostConsistentMonth ||
        data.personalHighlights.favouriteSportDay ||
        data.personalHighlights.activeWeeks > 0
      ));
      const hasYearOverYear = !!data.yearOverYear;

      const catalogue = [

        // 2. THE BIG PICTURE (Time & Elevation)
        { id: 'percent', label: 'Life in Motion', component: (props) => <PercentSlide data={data} {...props} />, duration: 8000 },
        { id: 'elevation', label: 'The Climb', component: (props) => <ElevationSlide data={data} {...props} />, duration: 6000 },
        { id: 'fuel', label: 'The Fuel Tank', component: (props) => <FuelSlide data={data} {...props} />, duration: 7000 },

        // 3. THE BASICS (Sports & Pace)
        { id: 'top-sports', label: 'Your Top Sports', component: (props) => <TopSportsSlide data={data} {...props} />, duration: getListDuration(data.topSports?.length) },
        { id: 'pace', label: 'The Consistent Cruiser', component: (props) => <PaceSlide data={data} {...props} />, duration: 7000 },

        // 4. SPEED FREAK (Fast, Slow, Short)
        { id: 'speed', label: 'The Need for Speed', component: (props) => <SpeedSlide data={data} {...props} />, duration: 6000 },
        ...(data.speed.slowestActivity ? [{ id: 'slowest', label: 'Slow and Steady', component: (props) => <SlowestSlide data={data} {...props} />, duration: 7000 }] : []),
        ...(data.shortestActivity ? [{ id: 'shortest', label: 'Shortest Activity', component: (props) => <ShortestSlide data={data} {...props} />, duration: 6000 }] : []),

        // 5. THE SCHEDULE (Heatmaps, Patterns, Consistency, YoY)
        { id: 'heatmap', label: 'Clockwatcher', component: (props) => <HeatmapSlide data={data} {...props} />, duration: 8000 },
        { id: 'weekly-pattern', label: 'The Weekly Grind', component: (props) => <WeeklyPatternSlide data={data} {...props} />, duration: 8000 },
        { id: 'top-months', label: 'Peak Performance Months', component: (props) => <TopMonthsSlide data={data} {...props} />, duration: getListDuration(data.topMonthsByDistance?.length) },
        ...(hasPersonalHighlights ? [{ id: 'personal-highlights', label: 'Your Rhythm and Habits', component: (props) => <PersonalHighlightsSlide data={data} {...props} />, duration: 8000 }] : []),
        ...(hasYearOverYear ? [{ id: 'year-over-year', label: `${data.yearOverYear.currentYear} vs ${data.yearOverYear.previousYear}`, component: (props) => <YearOverYearSlide data={data} {...props} />, duration: 8000 }] : []),

        // 6. HIGHLIGHTS & DISCOVERY
        ...(hasNewActivity ? [{ id: 'new-activity', label: 'A Sport You Explored', component: (props) => <NewActivitySlide data={data} {...props} />, duration: 6000 }] : []),
        ...(data.topLocation?.source === 'city' || (data.topLocation?.source === 'coords' && data.topLocation.name !== 'The Great Outdoors') ? [{ id: 'location', label: 'Your Favourite Playground', component: (props) => <LocationSlide data={data} {...props} />, duration: 6000 }] : []),

        // 7. FUN & GAMES
        { id: 'fun-stats', label: 'Time Well Spent', component: (props) => <FunStatsSlide data={data} {...props} />, duration: 8000 },
        ...((data.olympics.sprints > 0 || data.olympics.poolLengths > 0) ? [{ id: 'olympics', label: 'LA 2028 Calling', component: (props) => <OlympicsSlide data={data} {...props} />, duration: 8000 }] : []),

        // 8. SOCIAL & FAVORITES
        ...(hasSpotlight ? [{ id: 'spotlight', label: 'The Crowd Went Wild', component: (props) => <SpotlightSlide data={data} {...props} />, duration: 7000 }] : []),
        { id: 'kudos', label: 'The Social Butterfly', component: (props) => <KudosSlide data={data} {...props} />, duration: 6000 },

        // 9. THE WRAP UP
        { id: 'vibe', label: 'Vibe Check', component: (props) => <VibeSlide data={data} traits={vibeTraits} {...props} />, duration: 7000 },
        { id: 'summary', label: 'Summary Card', component: (props) => <SummarySlide data={data} traits={vibeTraits} {...props} />, duration: 10000 }
      ];
      const extras = extended ? catalogue : catalogue.filter(s => ['year-over-year','location','spotlight','vibe','summary'].includes(s.id));
      return [...mixTracks(data), ...extras];
  }, [data, extended]);

  return (
      <StoryViewer
          slides={slides}
          onClose={onClose}
          extended={extended} onMix={() => setExtended(v => !v)}
      />
  );
};

StoryContainer.propTypes = {
    data: PropTypes.object,
    onClose: PropTypes.func,
};

export default StoryContainer;
