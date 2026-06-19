import { useEffect, useState } from "react";
import api from "@/configs/axios";

const Footer = () => {

  const [showForm, setShowForm] = useState(false);

  const [reviews, setReviews] = useState<any[]>([]);

  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(5);

  // FETCH REVIEWS

  const fetchReviews = async () => {

    try {

      const { data } = await api.get("/api/reviews");

      setReviews(data);

    } catch (error) {

      console.log(error);

    }

  };

  useEffect(() => {

    fetchReviews();

  }, []);

  // ADD REVIEW

  const addReview = async () => {

    if (!name || !message) return;

    try {

      const { data } = await api.post("/api/reviews", {
        name,
        message,
        rating,
      });

      setReviews([data, ...reviews]);

      setName("");
      setMessage("");
      setRating(5);

      setShowForm(false);

    } catch (error) {

      console.log(error);

    }

  };

  return (

    <>

      {/* REVIEWS SECTION */}

      <section className="w-full py-24 px-6">

        <div className="max-w-7xl mx-auto">

          {/* HEADER */}

          <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-14">

            <div>

              <h2 className="text-5xl font-bold text-white">
                Latest Reviews
              </h2>

              <p className="text-gray-400 mt-4 text-lg">
                Trusted by developers worldwide
              </p>

            </div>

            <button
              onClick={() => setShowForm(true)}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:scale-105 transition-all duration-300 px-7 py-4 rounded-2xl text-white font-semibold shadow-lg shadow-indigo-500/20"
            >
              + Add Review
            </button>

          </div>

          {/* REVIEW FORM MODAL */}

          {showForm && (

            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">

              <div className="w-full max-w-2xl bg-[#0F172A] border border-white/10 rounded-[32px] p-8 shadow-2xl relative overflow-hidden">

                {/* GLOW EFFECT */}

                <div className="absolute -top-20 -right-20 w-60 h-60 bg-indigo-600/20 blur-3xl rounded-full"></div>

                <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-purple-600/20 blur-3xl rounded-full"></div>

                {/* FORM HEADER */}

                <div className="relative z-10 flex items-center justify-between mb-8">

                  <div>

                    <h2 className="text-3xl font-bold text-white">
                      Share Your Experience
                    </h2>

                    <p className="text-gray-400 mt-2">
                      Tell others what you think about our AI Builder
                    </p>

                  </div>

                  <button
                    onClick={() => setShowForm(false)}
                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 transition flex items-center justify-center text-white text-xl"
                  >
                    ×
                  </button>

                </div>

                {/* FORM */}

                <div className="relative z-10 space-y-6">

                  {/* NAME */}

                  <div>

                    <label className="text-sm text-gray-300 mb-2 block">
                      Your Name
                    </label>

                    <input
                      type="text"
                      placeholder="Enter your name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition"
                    />

                  </div>

                  {/* MESSAGE */}

                  <div>

                    <label className="text-sm text-gray-300 mb-2 block">
                      Your Review
                    </label>

                    <textarea
                      placeholder="Write your review here..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full h-36 bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white outline-none resize-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition"
                    />

                  </div>

                  {/* STAR RATING */}

                  <div>

                    <label className="text-sm text-gray-300 mb-3 block">
                      Your Rating
                    </label>

                    <div className="flex items-center gap-3">

                      {[1, 2, 3, 4, 5].map((star) => (

                        <button
                          key={star}
                          onClick={() => setRating(star)}
                          className={`text-4xl transition-all duration-200 hover:scale-125 ${
                            star <= rating
                              ? "text-yellow-400"
                              : "text-gray-600"
                          }`}
                        >
                          ★
                        </button>

                      ))}

                    </div>

                  </div>

                  {/* ACTION BUTTONS */}

                  <div className="flex gap-4 pt-4">

                    <button
                      onClick={addReview}
                      className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:scale-[1.02] transition-all duration-300 py-4 rounded-2xl text-white font-semibold text-lg shadow-lg shadow-indigo-500/30"
                    >
                      Submit Review
                    </button>

                    <button
                      onClick={() => setShowForm(false)}
                      className="px-8 py-4 rounded-2xl bg-white/10 hover:bg-white/20 transition text-white font-medium"
                    >
                      Cancel
                    </button>

                  </div>

                </div>

              </div>

            </div>

          )}

          {/* REVIEW CARDS */}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">

            {reviews.slice(0, 3).map((review: any, index) => (

              <div
                key={index}
                className="bg-[#111827] border border-gray-800 rounded-3xl p-6 hover:border-indigo-500 transition-all duration-300 hover:-translate-y-2"
              >

                {/* USER */}

                <div className="flex items-center gap-4 mb-5">

                  <div className="w-14 h-14 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-center text-white text-lg font-bold">
                    {review.name?.charAt(0)}
                  </div>

                  <div>

                    <h3 className="text-white font-semibold text-lg">
                      {review.name}
                    </h3>

                    {/* STARS */}

                    <div className="flex items-center gap-1 mt-1">

                      {[1, 2, 3, 4, 5].map((star) => (

                        <span
                          key={star}
                          className={`text-lg ${
                            star <= review.rating
                              ? "text-yellow-400"
                              : "text-gray-600"
                          }`}
                        >
                          ★
                        </span>

                      ))}

                    </div>

                  </div>

                </div>

                {/* REVIEW MESSAGE */}

                <p className="text-gray-300 leading-relaxed">
                  {review.message}
                </p>

              </div>

            ))}

          </div>

        </div>

      </section>

      {/* FOOTER */}

      <div className="text-center py-4 text-gray-400 text-sm border-t border-gray-800 mt-10">

        <p>
          Copyright © 2026 AI Website Builder - AmitGoswami
        </p>

      </div>

    </>

  );
};

export default Footer;