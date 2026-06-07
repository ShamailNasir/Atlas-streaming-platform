import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MovieCard from './MovieCard';

const MovieRow = ({ title, movies }) => {
    const rowRef = useRef(null);

    const slide = (offset) => {
        if (rowRef.current) {
            rowRef.current.scrollLeft += offset;
        }
    };

    if (!movies || movies.length === 0) return null;

    return (
        <div className="mb-8 px-4 md:px-12 group">
            <h2 className="text-white text-xl md:text-2xl font-bold mb-4 hover:text-gray-300 cursor-pointer transition">
                {title}
            </h2>

            <div className="relative">
                {/* Left Arrow */}
                <div
                    className="absolute left-0 top-0 bottom-0 z-40 bg-black/50 w-12 flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition duration-300 hover:bg-black/70"
                    onClick={() => slide(-500)}
                >
                    <ChevronLeft className="text-white w-8 h-8" />
                </div>

                {/* Scroll Container */}
                <div
                    ref={rowRef}
                    className="flex gap-4 overflow-x-scroll scrollbar-hide scroll-smooth pb-4"
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                    {movies.map((movie) => (
                        <MovieCard key={movie.id} movie={movie} />
                    ))}
                </div>

                {/* Right Arrow */}
                <div
                    className="absolute right-0 top-0 bottom-0 z-40 bg-black/50 w-12 flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition duration-300 hover:bg-black/70"
                    onClick={() => slide(500)}
                >
                    <ChevronRight className="text-white w-8 h-8" />
                </div>
            </div>
        </div>
    );
};

export default MovieRow;
