import React, { useState } from 'react';
import LearnVideo from '../../../components/LearnVideo';
import LearnArticle from './LearnArticle';
import LearnCategoryTabs from './LearnCategoryTabs';

function LearnHeader() {
    const [isVideo, setIsVideo] = useState(0);

    const handleFilter = (e) => {
        e.preventDefault();
        setIsVideo(1);
    }



    return (
        <section className="w-full bg-app-page py-16 px-6 md:px-20 text-center ">
            <div className="max-w-4xl mx-auto">
                <h1 className="text-4xl md:text-5xl font-bold text-app-ink mb-4">
                    Learn and Grow
                </h1>
                <p className="text-app-muted text-lg md:text-xl mb-6">
                    Empowering you with knowledge for a greener future. Discover tips, articles, and tools to lead a more sustainable life.
                </p>

                {/* Filter Buttons */}
                <div className="flex flex-wrap justify-center gap-3">

                    <button
                        onClick={(e)=> setIsVideo(0)}
                        className="bg-blue-600 text-white font-semibold px-6 py-2 rounded-full hover:bg-blue-700 transition-colors"
                    >
                        Articles
                    </button>
                    <button
                        onClick={(e)=> setIsVideo(1)}
                        className={"bg-blue-600 text-white font-semibold px-6 py-2 rounded-full hover:bg-blue-700 transition-colors"}
                    >
                        Videos
                    </button>
                </div>
            </div>
            <LearnCategoryTabs isVideo={isVideo}/>
            {isVideo===1? <LearnVideo/> : <LearnArticle/>}
         </section>
    );
}

export default LearnHeader;
