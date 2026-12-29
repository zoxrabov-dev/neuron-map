import Foundation

enum ApiError: Error {
    case notFound(id: Int)
    case server(code: Int, message: String)
    static let fallback = "unknown error"
}

typealias Handler = (Result<User, ApiError>) -> Void

actor ApiClient {
    static let shared = ApiClient()
    private var cache: [Int: User] = [:]
    let session: URLSession

    init(session: URLSession = .shared) { self.session = session }

    func user(id: Int, completion: @escaping Handler) {
        if let cached = cache[id] {
            completion(.success(cached))
            return
        }
        let url = URL(string: "/users/\(id)")!
        session.dataTask(with: url) { data, response, error in
            guard let data = data else {
                completion(.failure(.notFound(id: id)))
                return
            }
            self.store(decode(data), id: id)
        }.resume()
    }

    private func store(_ user: User, id: Int) {
        cache[id] = user
        NotificationCenter.default.post(name: .userLoaded, object: user)
    }

    subscript(id: Int) -> User? { cache[id] }
}

class ProfileController: UIViewController, Refreshable {
    @IBOutlet weak var nameLabel: UILabel!
    private lazy var client: ApiClient = .shared

    override func viewDidLoad() {
        super.viewDidLoad()
        nameLabel.text = NSLocalizedString("profile.title", comment: "")
        button.addTarget(self, action: #selector(reload), for: .touchUpInside)
    }

    @objc func reload() {
        switch state {
        case .idle: load(force: true)
        default: break
        }
    }
}
