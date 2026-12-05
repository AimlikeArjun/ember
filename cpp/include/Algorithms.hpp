#pragma once

#include <algorithm>
#include <cctype>
#include <string>
#include <vector>

namespace ember {

namespace algorithms {

inline std::string toLower(const std::string& input) {
    std::string out = input;
    std::transform(out.begin(), out.end(), out.begin(),
                   [](unsigned char ch) { return static_cast<char>(std::tolower(ch)); });
    return out;
}

inline bool containsCaseInsensitive(const std::string& haystack, const std::string& needle) {
    if (needle.empty()) return true;
    return toLower(haystack).find(toLower(needle)) != std::string::npos;
}

template <typename T, typename Comparator>
void mergeRange(std::vector<T>& arr, std::size_t left, std::size_t mid, std::size_t right, Comparator comp) {
    std::vector<T> merged;
    merged.reserve(right - left);

    std::size_t i = left;
    std::size_t j = mid;
    while (i < mid && j < right) {
        if (comp(arr[i], arr[j])) {
            merged.push_back(std::move(arr[i++]));
        } else {
            merged.push_back(std::move(arr[j++]));
        }
    }
    while (i < mid) merged.push_back(std::move(arr[i++]));
    while (j < right) merged.push_back(std::move(arr[j++]));

    for (std::size_t k = 0; k < merged.size(); ++k) {
        arr[left + k] = std::move(merged[k]);
    }
}

template <typename T, typename Comparator>
void mergeSortImpl(std::vector<T>& arr, std::size_t left, std::size_t right, Comparator comp) {
    if (right - left <= 1) return;
    std::size_t mid = left + (right - left) / 2;
    mergeSortImpl(arr, left, mid, comp);
    mergeSortImpl(arr, mid, right, comp);
    mergeRange(arr, left, mid, right, comp);
}

/**
 * Stable O(n log n) Merge Sort used across restaurant discovery,
 * menu price ordering, and revenue leaderboards.
 */
template <typename T, typename Comparator>
void mergeSort(std::vector<T>& arr, Comparator comp) {
    if (arr.size() > 1) {
        mergeSortImpl(arr, 0, arr.size(), comp);
    }
}

/**
 * O(log n) Binary Search over a sorted vector by string key extractor.
 * Returns index if found, or -1 if absent.
 */
template <typename T, typename KeyFn>
int binarySearchByKey(const std::vector<T>& sortedArr, const std::string& targetKey, KeyFn keyFn) {
    int low = 0;
    int high = static_cast<int>(sortedArr.size()) - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        const std::string& midKey = keyFn(sortedArr[static_cast<std::size_t>(mid)]);
        if (midKey == targetKey) return mid;
        if (midKey < targetKey) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    return -1;
}

} // namespace algorithms

} // namespace ember
